import {
  BoneNode,
  CanvasElement,
  Frame,
  LayerMeta,
  MeshCutLine,
  Point,
  Project,
} from '../types/animation';
import { drawElement, registerBitmapCanvas } from './canvasRenderer';

export interface PuppetMeshData {
  sourceCanvas: HTMLCanvasElement;
  hiResCanvas?: HTMLCanvasElement;
  hiResRect?: { x: number; y: number; width: number; height: number };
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

export function hasMovedBones(bones: BoneNode[]): boolean {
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

export function findNearestBone(bones: BoneNode[], x: number, y: number): BoneNode | null {
  if (bones.length === 0) return null;
  let best = bones[0];
  let bestDist = Math.hypot(bones[0].x - x, bones[0].y - y);
  for (let i = 1; i < bones.length; i++) {
    const d = Math.hypot(bones[i].x - x, bones[i].y - y);
    if (d < bestDist) {
      bestDist = d;
      best = bones[i];
    }
  }
  return best;
}

function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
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

function segmentsIntersect2D(
  a: Point,
  b: Point,
  c: Point,
  d: Point
): boolean {
  const ccw = (p1: Point, p2: Point, p3: Point) =>
    (p3.y - p1.y) * (p2.x - p1.x) - (p2.y - p1.y) * (p3.x - p1.x);
  const d1 = ccw(a, b, c);
  const d2 = ccw(a, b, d);
  const d3 = ccw(c, d, a);
  const d4 = ccw(c, d, b);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

export function renderBoundsHiResTexture(
  orderedEls: CanvasElement[],
  bounds: { x: number; y: number; width: number; height: number },
  showInvisibleStrokes = false
): HTMLCanvasElement | undefined {
  if (orderedEls.length === 0 || bounds.width <= 0 || bounds.height <= 0) return undefined;
  const maxDim = Math.max(bounds.width, bounds.height);
  const ss = Math.min(4, Math.max(2, 1600 / Math.max(1, maxDim)));
  const hw = Math.max(2, Math.min(2048, Math.round(bounds.width * ss)));
  const hh = Math.max(2, Math.min(2048, Math.round(bounds.height * ss)));
  const hr = document.createElement('canvas');
  hr.width = hw;
  hr.height = hh;
  const hCtx = hr.getContext('2d');
  if (!hCtx) return undefined;
  hCtx.imageSmoothingEnabled = true;
  hCtx.imageSmoothingQuality = 'high';
  hCtx.scale(hw / bounds.width, hh / bounds.height);
  hCtx.translate(-bounds.x, -bounds.y);
  for (const el of orderedEls) {
    drawElement(hCtx, el, showInvisibleStrokes);
  }
  return hr;
}

function triangleHasInk(
  imgData: Uint8ClampedArray,
  w: number,
  h: number,
  p0: Point,
  p1: Point,
  p2: Point,
  padPx = 3
): boolean {
  const minX = Math.max(0, Math.floor(Math.min(p0.x, p1.x, p2.x) - padPx));
  const maxX = Math.min(w - 1, Math.ceil(Math.max(p0.x, p1.x, p2.x) + padPx));
  const minY = Math.max(0, Math.floor(Math.min(p0.y, p1.y, p2.y) - padPx));
  const maxY = Math.min(h - 1, Math.ceil(Math.max(p0.y, p1.y, p2.y) + padPx));

  const area = (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x);
  const sign = area < 0 ? -1 : 1;
  const absArea = Math.abs(area) || 1;
  // Tolerance margin proportional to triangle edge lengths so pixels right near edge are kept
  const avgScale = Math.sqrt(absArea);
  const margin = padPx * avgScale;

  for (let py = minY; py <= maxY; py++) {
    const rowOff = py * w;
    for (let px = minX; px <= maxX; px++) {
      if (imgData[(rowOff + px) * 4 + 3] <= 1) continue;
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
  radiusPx: number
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
      if (dx * dx + dy * dy <= r2 && imgData[(rowOff + px) * 4 + 3] > 2) {
        return true;
      }
    }
  }
  return false;
}

interface MeshTopology {
  triangleRegionIds: number[];
  vertexRegionIds: number[];
  regionCount: number;
  contourEdges: [number, number][];
}

function computeMeshTopology(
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

  // Track edge counts & vertex -> triangle adjacency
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

  // Connected components BFS across shared vertices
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

  // Order largest component as region 0
  compSizes.sort((a, b) => b.count - a.count || a.centroidY - b.centroidY || a.centroidX - b.centroidX);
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

function detectEffectiveAlphaThreshold(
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
 * Pure two-pass chamfer (3-4-scaled) Euclidean distance field from inked pixels inside a sub-rect.
 * Distances are returned in canvas-pixel units on a compact grid (step >= 1) so even 4K layers run in ~1ms.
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
): {
  step: number;
  gw: number;
  gh: number;
  dist: Float32Array;
  sample: (x: number, y: number) => number;
  edgeCrossesInk: (ax: number, ay: number, bx: number, by: number, padPx?: number) => boolean;
} {
  const maxDim = Math.max(bw, bh);
  const step = Math.max(1, Math.ceil(maxDim / 180));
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
  // Forward pass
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
  // Backward pass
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
    const samples = Math.max(2, Math.ceil(len / Math.max(1.5, step)));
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

/**
 * Hit-tests a canvas point against a puppet mesh's actual triangulated geometry (optionally deformed by bones).
 */
export function hitTestPuppetMesh(
  mesh: PuppetMeshData,
  x: number,
  y: number,
  bones?: BoneNode[],
  hitPadding = 4
): boolean {
  const tris = getEffectiveMeshTriangles(mesh);
  if (tris.length === 0) return false;
  const verts =
    bones && bones.length > 0 && hasMovedBones(bones)
      ? computeDeformedMeshVertices(mesh, bones)
      : mesh.restVertices;

  for (let t = 0; t < tris.length; t++) {
    const [i0, i1, i2] = tris[t];
    const p0 = verts[i0];
    const p1 = verts[i1];
    const p2 = verts[i2];
    if (!p0 || !p1 || !p2) continue;

    const minX = Math.min(p0.x, p1.x, p2.x) - hitPadding;
    const maxX = Math.max(p0.x, p1.x, p2.x) + hitPadding;
    if (x < minX || x > maxX) continue;
    const minY = Math.min(p0.y, p1.y, p2.y) - hitPadding;
    const maxY = Math.max(p0.y, p1.y, p2.y) + hitPadding;
    if (y < minY || y > maxY) continue;

    const area = (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x);
    if (Math.abs(area) < 1e-4) continue;
    const sign = area < 0 ? -1 : 1;
    const w0 = ((p2.x - p1.x) * (y - p1.y) - (p2.y - p1.y) * (x - p1.x)) * sign;
    const w1 = ((p0.x - p2.x) * (y - p2.y) - (p0.y - p2.y) * (x - p2.x)) * sign;
    const w2 = ((p1.x - p0.x) * (y - p0.y) - (p1.y - p0.y) * (x - p0.x)) * sign;
    const edgeTol = -hitPadding * Math.sqrt(Math.abs(area));
    if (w0 >= edgeTol && w1 >= edgeTol && w2 >= edgeTol) {
      return true;
    }
  }
  return false;
}

export function buildPuppetMeshFromCanvas(
  sourceCanvas: HTMLCanvasElement,
  layerId: string,
  w: number,
  h: number,
  orderedEls?: CanvasElement[],
  showInvisibleStrokes = false,
  existingCutLines?: MeshCutLine[]
): PuppetMeshData | null {
  const sCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
  if (!sCtx) return null;

  const imgData = sCtx.getImageData(0, 0, w, h).data;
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

  const pad = 6;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(w - 1, maxX + pad);
  maxY = Math.min(h - 1, maxY + pad);

  const bw = Math.max(12, maxX - minX + 1);
  const bh = Math.max(12, maxY - minY + 1);

  // Higher-precision aspect-balanced mesh density so curves, fingers, faces, and limbs grip tightly
  const aspect = Math.max(0.25, Math.min(4, bw / bh));
  const cols = Math.max(22, Math.min(46, Math.round(34 * Math.sqrt(aspect))));
  const rows = Math.max(22, Math.min(46, Math.round(34 / Math.sqrt(aspect))));
  const stride = cols + 1;
  const cellW = bw / cols;
  const cellH = bh / rows;

  const restVertices: { x: number; y: number }[] = [];
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      restVertices.push({
        x: minX + (c / cols) * bw,
        y: minY + (r / rows) * bh,
      });
    }
  }

  // Tighter triangle inclusion using adaptive ink halo margin so exterior dead space is pruned cleanly
  const activeCells: boolean[] = new Array(cols * rows).fill(false);
  const triangles: [number, number, number][] = [];
  const triPad = Math.max(1.3, Math.min(2.2, Math.min(cellW, cellH) * 0.14));

  for (let r = 0; r < rows; r++) {
    const y0 = Math.max(0, Math.floor(minY + (r / rows) * bh) - 1);
    const y1 = Math.min(h - 1, Math.ceil(minY + ((r + 1) / rows) * bh) + 1);
    for (let c = 0; c < cols; c++) {
      const x0 = Math.max(0, Math.floor(minX + (c / cols) * bw) - 1);
      const x1 = Math.min(w - 1, Math.ceil(minX + ((c + 1) / cols) * bw) + 1);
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

      // Choose cell diagonal that aligns best with local silhouette contour (reduces sawtooth edges!)
      const ink00 = pointNearInk(imgData, w, h, restVertices[i00].x, restVertices[i00].y, 2);
      const ink10 = pointNearInk(imgData, w, h, restVertices[i10].x, restVertices[i10].y, 2);
      const ink01 = pointNearInk(imgData, w, h, restVertices[i01].x, restVertices[i01].y, 2);
      const ink11 = pointNearInk(imgData, w, h, restVertices[i11].x, restVertices[i11].y, 2);

      let useMainDiag = (r + c) % 2 === 0;
      if ((ink00 && ink11) && !(ink10 && ink01)) useMainDiag = true;
      else if ((ink10 && ink01) && !(ink00 && ink11)) useMainDiag = false;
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
            restVertices[tri[0]],
            restVertices[tri[1]],
            restVertices[tri[2]],
            triPad
          )
        ) {
          triangles.push(tri);
        }
      }
    }
  }

  // Fallback: if no triangles survived (ultra faint alpha), keep cell quads
  if (triangles.length === 0) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!activeCells[r * cols + c]) continue;
        const i00 = r * stride + c;
        const i10 = i00 + 1;
        const i01 = i00 + stride;
        const i11 = i01 + 1;
        triangles.push([i00, i10, i11], [i00, i11, i01]);
      }
    }
  }

  // Build exact distance field for precision multi-pass silhouette shrink-wrap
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

  const vertTris = new Map<number, number[]>();
  const origTriAreas = new Float32Array(triangles.length);
  for (let t = 0; t < triangles.length; t++) {
    const tri = triangles[t];
    const [a, b, c] = tri;
    origTriAreas[t] =
      (restVertices[b].x - restVertices[a].x) * (restVertices[c].y - restVertices[a].y) -
      (restVertices[b].y - restVertices[a].y) * (restVertices[c].x - restVertices[a].x);
    for (let k = 0; k < 3; k++) {
      const v = tri[k];
      if (!vertTris.has(v)) vertTris.set(v, []);
      vertTris.get(v)!.push(t);
    }
  }

  const safeHalo = Math.max(1.5, Math.min(2.6, Math.min(cellW, cellH) * 0.16));
  const maxStepPerPass = Math.min(cellW, cellH) * 0.55;
  const gradEps = Math.max(1, sdf.step);

  const isVertexMoveSafe = (vIdx: number, candX: number, candY: number): boolean => {
    const incTris = vertTris.get(vIdx) || [];
    for (const tIdx of incTris) {
      const [a, b, c] = triangles[tIdx];
      const pa = a === vIdx ? { x: candX, y: candY } : restVertices[a];
      const pb = b === vIdx ? { x: candX, y: candY } : restVertices[b];
      const pc = c === vIdx ? { x: candX, y: candY } : restVertices[c];
      const newArea = (pb.x - pa.x) * (pc.y - pa.y) - (pb.y - pa.y) * (pc.x - pa.x);
      if (origTriAreas[tIdx] * newArea <= 0 || Math.abs(newArea) < Math.abs(origTriAreas[tIdx]) * 0.18) {
        return false;
      }
    }
    // Guarantee no silhouette boundary edge cuts through actual object ink
    const cNbs = contourEdgeNeighbors.get(vIdx) || [];
    for (const nbIdx of cNbs) {
      const nb = restVertices[nbIdx];
      if (sdf.edgeCrossesInk(candX, candY, nb.x, nb.y, Math.max(0.8, safeHalo * 0.55))) {
        return false;
      }
    }
    return true;
  };

  // 3 passes of SDF gradient shrink-wrap so the mesh hugs tight curves, fingers, & corners seamlessly
  for (let pass = 0; pass < 3; pass++) {
    for (const vIdx of boundaryVertSet) {
      const v = restVertices[vIdx];
      const d = sdf.sample(v.x, v.y);
      if (d <= safeHalo + 0.35) continue;

      // Central difference gradient points away from ink; negate to march directly toward nearest contour
      const gx = sdf.sample(v.x + gradEps, v.y) - sdf.sample(v.x - gradEps, v.y);
      const gy = sdf.sample(v.x, v.y + gradEps) - sdf.sample(v.x, v.y - gradEps);
      const gLen = Math.hypot(gx, gy);
      if (gLen < 1e-4) continue;

      const dirX = -gx / gLen;
      const dirY = -gy / gLen;
      const targetTravel = Math.min(maxStepPerPass, Math.max(0, d - safeHalo));
      if (targetTravel < 0.5) continue;

      // Binary/stepped backoff for sharpest safe snap distance
      let moved = false;
      for (const frac of [1, 0.72, 0.48, 0.28]) {
        const travel = targetTravel * frac;
        const candX = Math.max(minX, Math.min(maxX, v.x + dirX * travel));
        const candY = Math.max(minY, Math.min(maxY, v.y + dirY * travel));
        if (sdf.sample(candX, candY) < safeHalo) continue;
        if (isVertexMoveSafe(vIdx, candX, candY)) {
          restVertices[vIdx] = { x: candX, y: candY };
          moved = true;
          break;
        }
      }
      if (!moved) continue;
    }
  }

  // Gentle contour fairing pass to eliminate jagged stair-stepping along curved silhouettes
  const smoothedUpdates = new Map<number, Point>();
  for (const vIdx of boundaryVertSet) {
    const cNbs = contourEdgeNeighbors.get(vIdx);
    if (!cNbs || cNbs.length !== 2) continue;
    const v = restVertices[vIdx];
    const pA = restVertices[cNbs[0]];
    const pB = restVertices[cNbs[1]];
    const midX = (pA.x + pB.x) * 0.5;
    const midY = (pA.y + pB.y) * 0.5;
    const candX = v.x + (midX - v.x) * 0.32;
    const candY = v.y + (midY - v.y) * 0.32;
    if (sdf.sample(candX, candY) < safeHalo) continue;
    if (isVertexMoveSafe(vIdx, candX, candY)) {
      smoothedUpdates.set(vIdx, { x: candX, y: candY });
    }
  }
  for (const [vIdx, pt] of smoothedUpdates) {
    restVertices[vIdx] = pt;
  }

  const bounds = { x: minX, y: minY, width: bw, height: bh };
  const hiResCanvas = orderedEls
    ? renderBoundsHiResTexture(orderedEls, bounds, showInvisibleStrokes)
    : undefined;

  const finalTopo = computeMeshTopology(restVertices.length, triangles, restVertices);

  let mesh: PuppetMeshData = {
    sourceCanvas,
    hiResCanvas,
    hiResRect: hiResCanvas ? bounds : undefined,
    layerId,
    bounds,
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

  if (existingCutLines && existingCutLines.length > 0) {
    for (const cut of existingCutLines) {
      const sliced = slicePuppetMeshWithLine(mesh, cut.a, cut.b, undefined, cut.id);
      if (sliced.didSlice) {
        mesh = sliced.mesh;
      }
    }
  }

  return mesh;
}

export function captureExactLayerPuppetMesh(
  project: Project,
  frameIndex: number,
  layerId: string
): PuppetMeshData | null {
  const frame = project.frames[frameIndex];
  if (!frame) return null;

  const w = project.width;
  const h = project.height;

  const layerMeta = project.layers.find((l) => l.id === layerId);
  const showLine = layerMeta?.lineArtVisible !== false;
  const showColor = layerMeta?.colorArtVisible !== false;
  const rawEls = frame.elements.filter((el) => {
    if (el.layerId !== layerId) return false;
    if (el.subLayer === 'color-art') return showColor;
    if (el.subLayer === 'line-art') return showLine;
    return true;
  });
  if (rawEls.length === 0) return null;

  const orderedEls = rawEls.some((el) => el.subLayer === 'color-art')
    ? [
        ...rawEls.filter((el) => el.subLayer === 'color-art'),
        ...rawEls.filter((el) => el.subLayer !== 'color-art'),
      ]
    : rawEls;

  const sourceCanvas = document.createElement('canvas');
  sourceCanvas.width = w;
  sourceCanvas.height = h;
  const sCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
  if (!sCtx) return null;
  sCtx.imageSmoothingEnabled = true;
  sCtx.imageSmoothingQuality = 'high';

  for (const el of orderedEls) {
    drawElement(sCtx, el);
  }

  const cutLines = frame.rigCutLinesByLayer?.[layerId];
  return buildPuppetMeshFromCanvas(sourceCanvas, layerId, w, h, orderedEls, false, cutLines);
}

/**
 * Captures the drawing on the active layer (or first non-empty visible layer)
 * into a 2D mesh ready for Bone Puppet deformation.
 */
export function captureLayerPuppetMesh(
  project: Project,
  frameIndex: number,
  preferredLayerId: string
): PuppetMeshData | null {
  const frame = project.frames[frameIndex];
  if (!frame) return null;

  let targetLayerId = preferredLayerId;
  let layerEls = frame.elements.filter((el) => el.layerId === targetLayerId);
  if (layerEls.length === 0) {
    for (const l of [...project.layers].reverse()) {
      if (!l.visible) continue;
      const cand = frame.elements.filter((el) => el.layerId === l.id);
      if (cand.length > 0) {
        targetLayerId = l.id;
        layerEls = cand;
        break;
      }
    }
  }
  if (layerEls.length === 0) return null;

  return captureExactLayerPuppetMesh(project, frameIndex, targetLayerId);
}

/**
 * Captures a separate PuppetMeshData for each anchored layer so multiple
 * materials across upper/lower layers deform under the same unified skeleton.
 */
export function captureMultiLayerPuppetMeshes(
  project: Project,
  frameIndex: number,
  layerIds: string[]
): PuppetMeshData[] {
  const uniqueIds = Array.from(new Set(layerIds));
  const meshes: PuppetMeshData[] = [];
  for (const id of uniqueIds) {
    const layerMeta = project.layers.find((l) => l.id === id);
    if (layerMeta && !layerMeta.visible) continue;
    const m = captureExactLayerPuppetMesh(project, frameIndex, id);
    if (m) meshes.push(m);
  }
  return meshes;
}

// ============================================================================
// REGION-ISOLATED SKINNING & SCISSOR LINE-CUTTER
// ============================================================================

export function findMeshRegionAtRestPoint(mesh: PuppetMeshData, x: number, y: number): number {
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

function getEffectiveMeshTriangles(mesh: PuppetMeshData): [number, number, number][] {
  if (mesh.triangles && mesh.triangles.length > 0) return mesh.triangles;
  const tris: [number, number, number][] = [];
  const stride = mesh.cols + 1;
  for (let r = 0; r < mesh.rows; r++) {
    for (let c = 0; c < mesh.cols; c++) {
      if (!mesh.activeCells[r * mesh.cols + c]) continue;
      const i00 = r * stride + c;
      const i10 = i00 + 1;
      const i01 = i00 + stride;
      const i11 = i01 + 1;
      tris.push([i00, i10, i11], [i00, i11, i01]);
    }
  }
  return tris;
}

export function computeDeformedMeshVertices(
  mesh: PuppetMeshData,
  bones: BoneNode[],
  falloffPad = 22,
  falloffPower = 2.2
): { x: number; y: number }[] {
  const verts = mesh.restVertices;
  if (bones.length === 0 || !hasMovedBones(bones)) {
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
        : findMeshRegionAtRestPoint(mesh, b.restX, b.restY);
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
    parent: BoneNode;
    child: BoneNode;
    rCos: number;
    rSin: number;
    cCos: number;
    cSin: number;
    stretch: number;
    perpScale: number;
    layerWeight: number;
  }

  const segsByRegion = new Map<number, SegTransform[]>();
  for (const b of bones) {
    if (!b.parentId) continue;
    const p = boneMap.get(b.parentId);
    if (!p) continue;
    const pReg = boneRegionMap.get(p.id) ?? 0;
    const cReg = boneRegionMap.get(b.id) ?? 0;
    // Never bridge segments across two scissor-separated parts!
    if (regionCount > 1 && pReg !== cReg) continue;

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

    const seg: SegTransform = {
      parent: p,
      child: b,
      rCos: Math.cos(-rAngle),
      rSin: Math.sin(-rAngle),
      cCos: Math.cos(cAngle),
      cSin: Math.sin(cAngle),
      stretch,
      perpScale,
      layerWeight,
    };

    if (!segsByRegion.has(cReg)) segsByRegion.set(cReg, []);
    segsByRegion.get(cReg)!.push(seg);
  }

  const deformed = new Array<{ x: number; y: number }>(verts.length);

  for (let i = 0; i < verts.length; i++) {
    const v = verts[i];
    const vReg = regionCount > 1 ? (mesh.vertexRegionIds[i] ?? 0) : 0;
    const regSegs = segsByRegion.get(vReg);

    if (regSegs && regSegs.length > 0) {
      let sumX = 0;
      let sumY = 0;
      let totalW = 0;
      for (let sIdx = 0; sIdx < regSegs.length; sIdx++) {
        const s = regSegs[sIdx];
        const d = distToSegment(
          v.x,
          v.y,
          s.parent.restX,
          s.parent.restY,
          s.child.restX,
          s.child.restY
        );
        const w = s.layerWeight / Math.pow(d + falloffPad, falloffPower);

        const vx = v.x - s.parent.restX;
        const vy = v.y - s.parent.restY;
        const lx = (vx * s.rCos - vy * s.rSin) * s.stretch;
        const ly = (vx * s.rSin + vy * s.rCos) * s.perpScale;
        const tx = s.parent.x + (lx * s.cCos - ly * s.cSin);
        const ty = s.parent.y + (lx * s.cSin + ly * s.cCos);

        sumX += tx * w;
        sumY += ty * w;
        totalW += w;
      }
      deformed[i] = { x: sumX / (totalW || 1), y: sumY / (totalW || 1) };
      continue;
    }

    // No segments in this region: check point bones in this region (supports split single-pin dragging!)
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
        const w = 1 / Math.pow(d + falloffPad, falloffPower);
        sumX += (v.x + (b.x - b.restX)) * w;
        sumY += (v.y + (b.y - b.restY)) * w;
        totalW += w;
      }
      deformed[i] = { x: sumX / (totalW || 1), y: sumY / (totalW || 1) };
    }
  }

  return deformed;
}

/**
 * Slices a PuppetMeshData cleanly along segment rawA -> rawB, duplicating vertices along
 * the cut seam so each half moves & deforms 100% independently with zero topological bridge.
 */
export function slicePuppetMeshWithLine(
  mesh: PuppetMeshData,
  rawA: Point,
  rawB: Point,
  bones?: BoneNode[],
  cutId?: string
): {
  mesh: PuppetMeshData;
  didSlice: boolean;
  restCutA: Point;
  restCutB: Point;
} {
  const lenSq = (rawB.x - rawA.x) * (rawB.x - rawA.x) + (rawB.y - rawA.y) * (rawB.y - rawA.y);
  if (lenSq < 16) {
    return { mesh, didSlice: false, restCutA: rawA, restCutB: rawB };
  }

  const baseTris = getEffectiveMeshTriangles(mesh);
  const visualVerts =
    bones && bones.length > 0 && hasMovedBones(bones)
      ? computeDeformedMeshVertices(mesh, bones)
      : mesh.restVertices;

  const abx = rawB.x - rawA.x;
  const aby = rawB.y - rawA.y;
  const abLen = Math.sqrt(lenSq);
  const nx = -aby / abLen;
  const ny = abx / abLen;

  const sideOf = (p: Point): number => {
    const s = (p.x - rawA.x) * nx + (p.y - rawA.y) * ny;
    return Math.abs(s) < 1e-3 ? 1e-3 : s;
  };

  const projT = (p: Point): number => ((p.x - rawA.x) * abx + (p.y - rawA.y) * aby) / lenSq;

  const nextRestVerts = mesh.restVertices.map((v) => ({ x: v.x, y: v.y }));
  const nextTris: [number, number, number][] = [];

  const posEdgeCutVert = new Map<string, number>();
  const negEdgeCutVert = new Map<string, number>();
  const cutSeamEdges: [number, number][] = [...(mesh.cutSeamEdges || [])];

  const getOrCreateCutVert = (u: number, v: number, tEdge: number, sidePos: boolean): number => {
    const lo = Math.min(u, v);
    const hi = Math.max(u, v);
    const key = `${lo}:${hi}`;
    const map = sidePos ? posEdgeCutVert : negEdgeCutVert;
    const cached = map.get(key);
    if (cached !== undefined) return cached;

    const rU = mesh.restVertices[u];
    const rV = mesh.restVertices[v];
    const newIdx = nextRestVerts.length;
    nextRestVerts.push({
      x: rU.x + (rV.x - rU.x) * tEdge,
      y: rU.y + (rV.y - rU.y) * tEdge,
    });
    map.set(key, newIdx);
    return newIdx;
  };

  let slicedCount = 0;

  for (let t = 0; t < baseTris.length; t++) {
    const [i0, i1, i2] = baseTris[t];
    const p0 = visualVerts[i0];
    const p1 = visualVerts[i1];
    const p2 = visualVerts[i2];

    const s0 = sideOf(p0);
    const s1 = sideOf(p1);
    const s2 = sideOf(p2);

    const allPos = s0 > 0 && s1 > 0 && s2 > 0;
    const allNeg = s0 < 0 && s1 < 0 && s2 < 0;
    if (allPos || allNeg) {
      nextTris.push([i0, i1, i2]);
      continue;
    }

    // Triangle straddles infinite line AB; identify alone vertex vs other two
    const idxArr = [i0, i1, i2];
    const ptArr = [p0, p1, p2];
    const sArr = [s0, s1, s2];

    const posCount = (s0 > 0 ? 1 : 0) + (s1 > 0 ? 1 : 0) + (s2 > 0 ? 1 : 0);
    const aloneSideIsPos = posCount === 1;
    let aloneLocal = 0;
    for (let k = 0; k < 3; k++) {
      if ((sArr[k] > 0) === aloneSideIsPos) {
        aloneLocal = k;
        break;
      }
    }
    const bLocal = (aloneLocal + 1) % 3;
    const cLocal = (aloneLocal + 2) % 3;

    const idxA = idxArr[aloneLocal];
    const idxB = idxArr[bLocal];
    const idxC = idxArr[cLocal];

    const pA = ptArr[aloneLocal];
    const pB = ptArr[bLocal];
    const pC = ptArr[cLocal];

    const sA = sArr[aloneLocal];
    const sB = sArr[bLocal];
    const sC = sArr[cLocal];

    const tAB = Math.max(0.001, Math.min(0.999, Math.abs(sA) / (Math.abs(sA) + Math.abs(sB))));
    const tAC = Math.max(0.001, Math.min(0.999, Math.abs(sA) / (Math.abs(sA) + Math.abs(sC))));

    const visAB = { x: pA.x + (pB.x - pA.x) * tAB, y: pA.y + (pB.y - pA.y) * tAB };
    const visAC = { x: pA.x + (pC.x - pA.x) * tAC, y: pA.y + (pC.y - pA.y) * tAC };

    const segProj1 = projT(visAB);
    const segProj2 = projT(visAC);
    const minProj = Math.min(segProj1, segProj2);
    const maxProj = Math.max(segProj1, segProj2);

    // Only cut triangles touched by segment [rawA, rawB]
    if (maxProj < -0.02 || minProj > 1.02) {
      nextTris.push([i0, i1, i2]);
      continue;
    }

    slicedCount += 1;

    // Duplicate cut vertices cleanly for each side so there is zero vertex bridge across the cut
    const cutAB_alone = getOrCreateCutVert(idxA, idxB, tAB, aloneSideIsPos);
    const cutAC_alone = getOrCreateCutVert(idxA, idxC, tAC, aloneSideIsPos);
    const cutAB_other = getOrCreateCutVert(idxA, idxB, tAB, !aloneSideIsPos);
    const cutAC_other = getOrCreateCutVert(idxA, idxC, tAC, !aloneSideIsPos);

    // Alone side: 1 triangle
    nextTris.push([idxA, cutAB_alone, cutAC_alone]);
    // Other side: 2 triangles (quad split cleanly along original orientation)
    nextTris.push([idxB, idxC, cutAC_other]);
    nextTris.push([idxB, cutAC_other, cutAB_other]);

    cutSeamEdges.push([cutAB_alone, cutAC_alone]);
    cutSeamEdges.push([cutAB_other, cutAC_other]);
  }

  // Approximate rest-space coordinates for rawA / rawB so cutLines replay faithfully
  const mapVisualToRest = (pt: Point): Point => {
    if (!bones || bones.length === 0 || !hasMovedBones(bones)) return { x: pt.x, y: pt.y };
    let bestIdx = 0;
    let bestD2 = Infinity;
    for (let i = 0; i < visualVerts.length; i++) {
      const dx = visualVerts[i].x - pt.x;
      const dy = visualVerts[i].y - pt.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestIdx = i;
      }
    }
    const v = visualVerts[bestIdx];
    const r = mesh.restVertices[bestIdx];
    return { x: pt.x + (r.x - v.x), y: pt.y + (r.y - v.y) };
  };

  const restCutA = mapVisualToRest(rawA);
  const restCutB = mapVisualToRest(rawB);

  if (slicedCount === 0) {
    return { mesh, didSlice: false, restCutA, restCutB };
  }

  const nextTopo = computeMeshTopology(nextRestVerts.length, nextTris, nextRestVerts);
  const nextCutLines: MeshCutLine[] = [
    ...(mesh.cutLines || []),
    { id: cutId || `cut-${Date.now()}`, a: restCutA, b: restCutB },
  ];

  return {
    didSlice: true,
    restCutA,
    restCutB,
    mesh: {
      ...mesh,
      restVertices: nextRestVerts,
      triangles: nextTris,
      triangleRegionIds: nextTopo.triangleRegionIds,
      vertexRegionIds: nextTopo.vertexRegionIds,
      regionCount: nextTopo.regionCount,
      contourEdges: nextTopo.contourEdges,
      cutSeamEdges,
      cutLines: nextCutLines,
    },
  };
}

/**
 * Updates existing bones after a scissor mesh cut:
 * 1) Reassigns each bone's regionId to its mesh piece.
 * 2) Severs parent-child bone links crossing the cut line.
 * 3) If multiple independent mesh parts exist, ensures every separated piece has at least
 *    one root handle bone so the artist can immediately drag & animate each piece independently!
 */
export function splitBonesAcrossCutLine(
  bones: BoneNode[],
  meshes: PuppetMeshData[],
  cutA: Point,
  cutB: Point
): BoneNode[] {
  if (meshes.length === 0) return bones;

  const primary = meshes[0];
  const findMeshForBone = (b: BoneNode): PuppetMeshData =>
    meshes.find((m) => m.layerId === b.layerId) || primary;

  // 1. Update regionId for all existing bones
  const updated = bones.map((b) => {
    const m = findMeshForBone(b);
    return {
      ...b,
      regionId: findMeshRegionAtRestPoint(m, b.restX, b.restY),
    };
  });

  const byId = new Map<string, BoneNode>(updated.map((b) => [b.id, b]));

  // 2. Sever any parent->child bone link across different regions or intersecting cutA->cutB
  for (let i = 0; i < updated.length; i++) {
    const b = updated[i];
    if (!b.parentId) continue;
    const p = byId.get(b.parentId);
    if (!p) continue;
    const sameLayer = (b.layerId || primary.layerId) === (p.layerId || primary.layerId);
    const diffRegion = sameLayer && b.regionId !== p.regionId;
    const crossesCut =
      segmentsIntersect2D(cutA, cutB, { x: p.x, y: p.y }, { x: b.x, y: b.y }) ||
      segmentsIntersect2D(cutA, cutB, { x: p.restX, y: p.restY }, { x: b.restX, y: b.restY });
    if (diffRegion || crossesCut) {
      updated[i] = { ...b, parentId: null };
    }
  }

  // 3. Ensure every separated region in any multi-part mesh has at least 1 control handle bone
  const now = Date.now();
  let extraCounter = 0;

  for (const m of meshes) {
    if ((m.regionCount || 1) <= 1) continue;
    for (let r = 0; r < m.regionCount; r++) {
      const hasBoneHere = updated.some(
        (b) => (b.layerId || m.layerId) === m.layerId && (b.regionId ?? 0) === r
      );
      if (hasBoneHere) continue;

      // Compute centroid of vertices in region r (and current deformed offset if any)
      let sumX = 0;
      let sumY = 0;
      let cnt = 0;
      for (let vIdx = 0; vIdx < m.restVertices.length; vIdx++) {
        if ((m.vertexRegionIds[vIdx] ?? 0) === r) {
          sumX += m.restVertices[vIdx].x;
          sumY += m.restVertices[vIdx].y;
          cnt += 1;
        }
      }
      if (cnt === 0) continue;
      const cx = sumX / cnt;
      const cy = sumY / cnt;
      extraCounter += 1;
      updated.push({
        id: `bone-part-${now}-${r}-${extraCounter}`,
        parentId: null,
        restX: cx,
        restY: cy,
        x: cx,
        y: cy,
        layerId: m.layerId,
        label: `Parte ${r + 1}`,
        regionId: r,
      });
    }
  }

  return updated;
}

/**
 * Bakes each independent cut region of a mesh onto its own separate Layer
 * so the user can also manipulate/toggle/animate each cut part independently in the Layers panel.
 */
export function bakeMeshRegionsToSeparateLayers(
  project: Project,
  frameIndex: number,
  mesh: PuppetMeshData,
  bones: BoneNode[]
): {
  nextLayers: LayerMeta[];
  nextFrame: Frame;
  createdLayerIds: string[];
  updatedBones: BoneNode[];
} | null {
  const regionCount = Math.max(1, mesh.regionCount || 1);
  if (regionCount <= 1) return null;
  const currFrame = project.frames[frameIndex];
  if (!currFrame) return null;

  const origLayerIdx = project.layers.findIndex((l) => l.id === mesh.layerId);
  const origLayer = origLayerIdx >= 0 ? project.layers[origLayerIdx] : null;
  const baseName = origLayer?.name || 'Objeto';
  const deformed = computeDeformedMeshVertices(mesh, bones);
  const tris = getEffectiveMeshTriangles(mesh);

  const now = Date.now();
  const createdLayerIds: string[] = [];
  const createdLayers: LayerMeta[] = [];
  const createdElements: CanvasElement[] = [];

  for (let reg = 0; reg < regionCount; reg++) {
    const regTris = tris.filter((_, tIdx) => (mesh.triangleRegionIds[tIdx] ?? 0) === reg);
    if (regTris.length === 0) continue;

    // Render only triangles belonging to this region at full project resolution
    const partCanvas = document.createElement('canvas');
    partCanvas.width = project.width;
    partCanvas.height = project.height;
    const pCtx = partCanvas.getContext('2d');
    if (pCtx) {
      pCtx.imageSmoothingEnabled = true;
      pCtx.imageSmoothingQuality = 'high';
      const partMesh: PuppetMeshData = {
        ...mesh,
        triangles: regTris,
        triangleRegionIds: regTris.map(() => 0),
        regionCount: 1,
      };
      const texImg = mesh.hiResCanvas || mesh.sourceCanvas;
      const uvRect =
        mesh.hiResCanvas && mesh.hiResRect
          ? mesh.hiResRect
          : { x: 0, y: 0, width: mesh.sourceCanvas.width, height: mesh.sourceCanvas.height };

      if (!renderMeshWebGL(pCtx, partMesh, deformed, texImg, uvRect, 0, 0, project.width, project.height)) {
        renderMeshSoftwareFallback(
          pCtx,
          partMesh,
          deformed,
          texImg,
          uvRect,
          0,
          0,
          project.width,
          project.height
        );
      }
    }

    const newLayerId = reg === 0 ? mesh.layerId : `layer-split-${now}-${reg}`;
    const dataUrl = partCanvas.toDataURL('image/png');
    registerBitmapCanvas(dataUrl, partCanvas);

    createdLayerIds.push(newLayerId);
    if (reg > 0) {
      createdLayers.push({
        id: newLayerId,
        name: `${baseName} (Parte ${reg + 1})`,
        visible: true,
        opacity: origLayer?.opacity ?? 1,
        blendMode: origLayer?.blendMode,
      });
    }

    createdElements.push({
      id: `split-part-${now}-${reg}`,
      layerId: newLayerId,
      type: 'bitmap',
      x: 0,
      y: 0,
      width: project.width,
      height: project.height,
      dataUrl,
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 1,
    });
  }

  // Remap layerId on bones belonging to each region and bake rest=current positions
  const updatedBones: BoneNode[] = bones.map((b) => {
    const isTarget = !b.layerId || b.layerId === mesh.layerId;
    if (!isTarget) return { ...b };
    const reg =
      typeof b.regionId === 'number' && b.regionId >= 0 && b.regionId < regionCount
        ? b.regionId
        : findMeshRegionAtRestPoint(mesh, b.restX, b.restY);
    const targetLid = createdLayerIds[reg] || mesh.layerId;
    return {
      ...b,
      layerId: targetLid,
      regionId: 0,
      restX: b.x,
      restY: b.y,
    };
  });

  // Sever any remaining cross-layer parent chains
  const boneById = new Map(updatedBones.map((b) => [b.id, b]));
  for (let i = 0; i < updatedBones.length; i++) {
    const b = updatedBones[i];
    if (!b.parentId) continue;
    const p = boneById.get(b.parentId);
    if (p && p.layerId !== b.layerId) {
      updatedBones[i] = { ...b, parentId: null };
    }
  }

  const nextLayers = [...project.layers];
  if (origLayerIdx >= 0) {
    nextLayers[origLayerIdx] = {
      ...nextLayers[origLayerIdx],
      name: `${baseName} (Parte 1)`,
    };
    nextLayers.splice(origLayerIdx + 1, 0, ...createdLayers);
  } else {
    nextLayers.push(...createdLayers);
  }

  const remainingElements = currFrame.elements.filter((el) => el.layerId !== mesh.layerId);
  const nextCutMap = { ...(currFrame.rigCutLinesByLayer || {}) };
  delete nextCutMap[mesh.layerId];

  const nextFrame: Frame = {
    ...currFrame,
    elements: [...remainingElements, ...createdElements],
    rigBones: updatedBones.length > 0 ? updatedBones : undefined,
    rigLayerIds: Array.from(new Set([...(currFrame.rigLayerIds || []), ...createdLayerIds])),
    rigCutLinesByLayer: Object.keys(nextCutMap).length > 0 ? nextCutMap : undefined,
  };

  return { nextLayers, nextFrame, createdLayerIds, updatedBones };
}

// ============================================================================
// WEBGL + SOFTWARE TRIANGLE MESH RASTERIZER
// ============================================================================

interface WebGLPuppetRenderer {
  canvas: HTMLCanvasElement;
  gl: WebGLRenderingContext;
  program: WebGLProgram;
  aPosLoc: number;
  aUvLoc: number;
  uOriginLoc: WebGLUniformLocation | null;
  uSizeLoc: WebGLUniformLocation | null;
  uTexLoc: WebGLUniformLocation | null;
  posBuf: WebGLBuffer;
  uvBuf: WebGLBuffer;
  idxBuf: WebGLBuffer;
  textures: Map<HTMLCanvasElement, WebGLTexture>;
}

let cachedGlRenderer: WebGLPuppetRenderer | null = null;
let glInitAttempted = false;

function compileGlShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function getWebGLPuppetRenderer(): WebGLPuppetRenderer | null {
  if (cachedGlRenderer) {
    if (!cachedGlRenderer.gl.isContextLost()) {
      return cachedGlRenderer;
    }
    cachedGlRenderer = null;
    glInitAttempted = false;
  }
  if (glInitAttempted) return null;
  glInitAttempted = true;

  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      preserveDrawingBuffer: true,
    });
    if (!gl) return null;

    const vs = compileGlShader(
      gl,
      gl.VERTEX_SHADER,
      `
      attribute vec2 a_pos;
      attribute vec2 a_uv;
      uniform vec2 u_origin;
      uniform vec2 u_size;
      varying vec2 v_uv;
      void main() {
        vec2 clip = ((a_pos - u_origin) / u_size) * 2.0 - 1.0;
        gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
        v_uv = a_uv;
      }
    `
    );
    const fs = compileGlShader(
      gl,
      gl.FRAGMENT_SHADER,
      `
      precision mediump float;
      uniform sampler2D u_tex;
      varying vec2 v_uv;
      void main() {
        gl_FragColor = texture2D(u_tex, v_uv);
      }
    `
    );
    if (!vs || !fs) return null;

    const program = gl.createProgram();
    if (!program) return null;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }

    const posBuf = gl.createBuffer();
    const uvBuf = gl.createBuffer();
    const idxBuf = gl.createBuffer();
    if (!posBuf || !uvBuf || !idxBuf) return null;

    cachedGlRenderer = {
      canvas,
      gl,
      program,
      aPosLoc: gl.getAttribLocation(program, 'a_pos'),
      aUvLoc: gl.getAttribLocation(program, 'a_uv'),
      uOriginLoc: gl.getUniformLocation(program, 'u_origin'),
      uSizeLoc: gl.getUniformLocation(program, 'u_size'),
      uTexLoc: gl.getUniformLocation(program, 'u_tex'),
      posBuf,
      uvBuf,
      idxBuf,
      textures: new Map(),
    };
    return cachedGlRenderer;
  } catch {
    return null;
  }
}

function getOrUploadGlTexture(
  renderer: WebGLPuppetRenderer,
  img: HTMLCanvasElement
): WebGLTexture | null {
  const existing = renderer.textures.get(img);
  if (existing) {
    renderer.textures.delete(img);
    renderer.textures.set(img, existing);
    return existing;
  }

  const { gl } = renderer;
  const tex = gl.createTexture();
  if (!tex) return null;

  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);

  if (renderer.textures.size >= 24) {
    const oldest = renderer.textures.keys().next().value;
    if (oldest) {
      const oldTex = renderer.textures.get(oldest);
      if (oldTex) gl.deleteTexture(oldTex);
      renderer.textures.delete(oldest);
    }
  }
  renderer.textures.set(img, tex);
  return tex;
}

function renderMeshWebGL(
  ctx: CanvasRenderingContext2D,
  mesh: PuppetMeshData,
  deformed: { x: number; y: number }[],
  texImg: HTMLCanvasElement,
  uvRect: { x: number; y: number; width: number; height: number },
  minX: number,
  minY: number,
  rw: number,
  rh: number
): boolean {
  const renderer = getWebGLPuppetRenderer();
  if (!renderer) return false;

  const { gl, canvas } = renderer;
  const tex = getOrUploadGlTexture(renderer, texImg);
  if (!tex) return false;

  const vertsCount = mesh.restVertices.length;
  const positions = new Float32Array(vertsCount * 2);
  const uvs = new Float32Array(vertsCount * 2);
  for (let i = 0; i < vertsCount; i++) {
    const rv = mesh.restVertices[i];
    positions[i * 2] = deformed[i].x;
    positions[i * 2 + 1] = deformed[i].y;
    uvs[i * 2] = (rv.x - uvRect.x) / uvRect.width;
    uvs[i * 2 + 1] = (rv.y - uvRect.y) / uvRect.height;
  }

  const tris = getEffectiveMeshTriangles(mesh);
  if (tris.length === 0) return true;
  const triIndices = new Uint16Array(tris.length * 3);
  for (let t = 0; t < tris.length; t++) {
    triIndices[t * 3] = tris[t][0];
    triIndices[t * 3 + 1] = tris[t][1];
    triIndices[t * 3 + 2] = tris[t][2];
  }

  const outScale = Math.min(2, Math.max(1, 2048 / Math.max(rw, rh)));
  const gw = Math.max(2, Math.round(rw * outScale));
  const gh = Math.max(2, Math.round(rh * outScale));
  if (canvas.width !== gw || canvas.height !== gh) {
    canvas.width = gw;
    canvas.height = gh;
  }

  gl.viewport(0, 0, gw, gh);
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);

  gl.useProgram(renderer.program);
  gl.uniform2f(renderer.uOriginLoc, minX, minY);
  gl.uniform2f(renderer.uSizeLoc, rw, rh);

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.uniform1i(renderer.uTexLoc, 0);

  gl.bindBuffer(gl.ARRAY_BUFFER, renderer.posBuf);
  gl.bufferData(gl.ARRAY_BUFFER, positions, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(renderer.aPosLoc);
  gl.vertexAttribPointer(renderer.aPosLoc, 2, gl.FLOAT, false, 0, 0);

  gl.bindBuffer(gl.ARRAY_BUFFER, renderer.uvBuf);
  gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(renderer.aUvLoc);
  gl.vertexAttribPointer(renderer.aUvLoc, 2, gl.FLOAT, false, 0, 0);

  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, renderer.idxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triIndices, gl.DYNAMIC_DRAW);

  gl.drawElements(gl.TRIANGLES, triIndices.length, gl.UNSIGNED_SHORT, 0);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, 0, 0, gw, gh, minX, minY, rw, rh);
  ctx.restore();
  return true;
}

function renderMeshSoftwareFallback(
  ctx: CanvasRenderingContext2D,
  mesh: PuppetMeshData,
  deformed: { x: number; y: number }[],
  texImg: HTMLCanvasElement,
  uvRect: { x: number; y: number; width: number; height: number },
  minX: number,
  minY: number,
  rw: number,
  rh: number
) {
  const tCtx = texImg.getContext('2d', { willReadFrequently: true });
  if (!tCtx) return;
  const tw = texImg.width;
  const th = texImg.height;
  const texData = tCtx.getImageData(0, 0, tw, th).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = rw;
  outCanvas.height = rh;
  const oCtx = outCanvas.getContext('2d');
  if (!oCtx) return;
  const outImg = oCtx.createImageData(rw, rh);
  const outData = outImg.data;

  const rasterTri = (i0: number, i1: number, i2: number) => {
    const d0 = deformed[i0];
    const d1 = deformed[i1];
    const d2 = deformed[i2];
    const r0 = mesh.restVertices[i0];
    const r1 = mesh.restVertices[i1];
    const r2 = mesh.restVertices[i2];

    const u0 = ((r0.x - uvRect.x) / uvRect.width) * tw;
    const v0 = ((r0.y - uvRect.y) / uvRect.height) * th;
    const u1 = ((r1.x - uvRect.x) / uvRect.width) * tw;
    const v1 = ((r1.y - uvRect.y) / uvRect.height) * th;
    const u2 = ((r2.x - uvRect.x) / uvRect.width) * tw;
    const v2 = ((r2.y - uvRect.y) / uvRect.height) * th;

    let area = (d1.x - d0.x) * (d2.y - d0.y) - (d1.y - d0.y) * (d2.x - d0.x);
    if (Math.abs(area) < 1e-4) return;
    const sign = area < 0 ? -1 : 1;
    area *= sign;

    const xMin = Math.max(0, Math.floor(Math.min(d0.x, d1.x, d2.x) - minX));
    const xMax = Math.min(rw - 1, Math.ceil(Math.max(d0.x, d1.x, d2.x) - minX));
    const yMin = Math.max(0, Math.floor(Math.min(d0.y, d1.y, d2.y) - minY));
    const yMax = Math.min(rh - 1, Math.ceil(Math.max(d0.y, d1.y, d2.y) - minY));

    for (let py = yMin; py <= yMax; py++) {
      const wy = minY + py + 0.5;
      for (let px = xMin; px <= xMax; px++) {
        const wx = minX + px + 0.5;
        const w0 = ((d2.x - d1.x) * (wy - d1.y) - (d2.y - d1.y) * (wx - d1.x)) * sign;
        const w1 = ((d0.x - d2.x) * (wy - d2.y) - (d0.y - d2.y) * (wx - d2.x)) * sign;
        const w2 = ((d1.x - d0.x) * (wy - d0.y) - (d1.y - d0.y) * (wx - d0.x)) * sign;
        if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;

        const b0 = w0 / area;
        const b1 = w1 / area;
        const b2 = w2 / area;
        const sx = b0 * u0 + b1 * u1 + b2 * u2 - 0.5;
        const sy = b0 * v0 + b1 * v1 + b2 * v2 - 0.5;

        const ix0 = Math.max(0, Math.min(tw - 1, Math.floor(sx)));
        const iy0 = Math.max(0, Math.min(th - 1, Math.floor(sy)));
        const ix1 = Math.min(tw - 1, ix0 + 1);
        const iy1 = Math.min(th - 1, iy0 + 1);
        const fx = Math.max(0, Math.min(1, sx - ix0));
        const fy = Math.max(0, Math.min(1, sy - iy0));

        const p00 = (iy0 * tw + ix0) * 4;
        const p10 = (iy0 * tw + ix1) * 4;
        const p01 = (iy1 * tw + ix0) * 4;
        const p11 = (iy1 * tw + ix1) * 4;

        const k00 = (1 - fx) * (1 - fy);
        const k10 = fx * (1 - fy);
        const k01 = (1 - fx) * fy;
        const k11 = fx * fy;

        const a00 = texData[p00 + 3] * k00;
        const a10 = texData[p10 + 3] * k10;
        const a01 = texData[p01 + 3] * k01;
        const a11 = texData[p11 + 3] * k11;
        const srcA = (a00 + a10 + a01 + a11) / 255;
        if (srcA < 0.002) continue;

        const srcR = (texData[p00] * a00 + texData[p10] * a10 + texData[p01] * a01 + texData[p11] * a11) / (srcA * 255);
        const srcG = (texData[p00 + 1] * a00 + texData[p10 + 1] * a10 + texData[p01 + 1] * a01 + texData[p11 + 1] * a11) / (srcA * 255);
        const srcB = (texData[p00 + 2] * a00 + texData[p10 + 2] * a10 + texData[p01 + 2] * a01 + texData[p11 + 2] * a11) / (srcA * 255);

        const o = (py * rw + px) * 4;
        const dstA = outData[o + 3] / 255;
        const outA = srcA + dstA * (1 - srcA);
        if (outA > 0) {
          outData[o] = Math.round((srcR * srcA + outData[o] * dstA * (1 - srcA)) / outA);
          outData[o + 1] = Math.round((srcG * srcA + outData[o + 1] * dstA * (1 - srcA)) / outA);
          outData[o + 2] = Math.round((srcB * srcA + outData[o + 2] * dstA * (1 - srcA)) / outA);
          outData[o + 3] = Math.round(outA * 255);
        }
      }
    }
  };

  const tris = getEffectiveMeshTriangles(mesh);
  for (let t = 0; t < tris.length; t++) {
    rasterTri(tris[t][0], tris[t][1], tris[t][2]);
  }

  oCtx.putImageData(outImg, 0, 0);
  ctx.drawImage(outCanvas, minX, minY);
}

export function renderDeformedPuppet(
  ctx: CanvasRenderingContext2D,
  mesh: PuppetMeshData,
  bones: BoneNode[],
  falloffPad = 22,
  falloffPower = 2.2
) {
  if (bones.length === 0 || !hasMovedBones(bones)) {
    ctx.drawImage(mesh.sourceCanvas, 0, 0);
    return;
  }

  // Only take raw un-cut fast drawImage when there is 1 unbroken mesh and 1 single root bone
  const isUncutSingleMesh = (mesh.regionCount || 1) <= 1 && (!mesh.cutLines || mesh.cutLines.length === 0);
  const hasAnySegment = bones.some((b) => Boolean(b.parentId));
  if (isUncutSingleMesh && !hasAnySegment && bones.length === 1) {
    const root = bones[0];
    const dx = root.x - root.restX;
    const dy = root.y - root.restY;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(mesh.sourceCanvas, dx, dy);
    ctx.restore();
    return;
  }

  const deformed = computeDeformedMeshVertices(mesh, bones, falloffPad, falloffPower);

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < deformed.length; i++) {
    const pt = deformed[i];
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  }
  if (!Number.isFinite(minX) || !Number.isFinite(minY)) return;

  const bx = Math.floor(minX - 4);
  const by = Math.floor(minY - 4);
  const rw = Math.max(2, Math.ceil(maxX + 4) - bx);
  const rh = Math.max(2, Math.ceil(maxY + 4) - by);

  const texImg = mesh.hiResCanvas || mesh.sourceCanvas;
  const uvRect =
    mesh.hiResCanvas && mesh.hiResRect
      ? mesh.hiResRect
      : { x: 0, y: 0, width: mesh.sourceCanvas.width, height: mesh.sourceCanvas.height };

  if (!renderMeshWebGL(ctx, mesh, deformed, texImg, uvRect, bx, by, rw, rh)) {
    renderMeshSoftwareFallback(ctx, mesh, deformed, texImg, uvRect, bx, by, rw, rh);
  }
}

export function bakePuppetToCanvas(
  project: Project,
  mesh: PuppetMeshData,
  bones: BoneNode[],
  falloffPad = 22,
  falloffPower = 2.2
): { dataUrl: string; canvas: HTMLCanvasElement } {
  const out = document.createElement('canvas');
  out.width = project.width;
  out.height = project.height;
  const ctx = out.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    renderDeformedPuppet(ctx, mesh, bones, falloffPad, falloffPower);
  }
  return { dataUrl: out.toDataURL('image/png'), canvas: out };
}

/**
 * Real FABRIK (Forward And Backward Reaching Inverse Kinematics) solver.
 */
export function solveBoneIK(
  bones: BoneNode[],
  targetBoneId: string,
  targetX: number,
  targetY: number,
  pinRoot = true
): BoneNode[] {
  if (bones.length === 0) return bones;

  const boneMap = new Map<string, BoneNode>();
  for (const b of bones) boneMap.set(b.id, { ...b });

  const target = boneMap.get(targetBoneId);
  if (!target) return bones;

  const chainReversed: BoneNode[] = [target];
  let curr: BoneNode = target;
  const visited = new Set<string>([target.id]);
  while (curr.parentId && chainReversed.length < 6) {
    if (visited.has(curr.parentId)) break;
    const p = boneMap.get(curr.parentId);
    if (!p) break;
    visited.add(p.id);
    chainReversed.push(p);
    curr = p;
  }
  const chain = chainReversed.reverse();

  const chainIds = new Set(chain.map((b) => b.id));
  const translateSubtree = (parentId: string, dx: number, dy: number) => {
    if (Math.abs(dx) < 1e-4 && Math.abs(dy) < 1e-4) return;
    for (const b of boneMap.values()) {
      if (b.parentId === parentId && !chainIds.has(b.id)) {
        b.x += dx;
        b.y += dy;
        translateSubtree(b.id, dx, dy);
      }
    }
  };

  if (chain.length === 1) {
    const dx = targetX - target.x;
    const dy = targetY - target.y;
    target.x = targetX;
    target.y = targetY;
    translateSubtree(target.id, dx, dy);
    return bones.map((b) => boneMap.get(b.id) || b);
  }

  const oldPos = chain.map((b) => ({ x: b.x, y: b.y }));
  const lengths: number[] = [];
  let totalLength = 0;
  for (let i = 0; i < chain.length - 1; i++) {
    const a = chain[i];
    const b = chain[i + 1];
    const len = Math.max(4, Math.hypot(b.restX - a.restX, b.restY - a.restY));
    lengths.push(len);
    totalLength += len;
  }

  const pos = chain.map((b) => ({ x: b.x, y: b.y }));
  const rootAnchor = { x: pos[0].x, y: pos[0].y };
  const distToRoot = Math.hypot(targetX - rootAnchor.x, targetY - rootAnchor.y);

  if (pinRoot && distToRoot >= totalLength) {
    const dirX = distToRoot > 1e-4 ? (targetX - rootAnchor.x) / distToRoot : 1;
    const dirY = distToRoot > 1e-4 ? (targetY - rootAnchor.y) / distToRoot : 0;
    pos[0] = { x: rootAnchor.x, y: rootAnchor.y };
    for (let i = 0; i < chain.length - 1; i++) {
      pos[i + 1] = {
        x: pos[i].x + dirX * lengths[i],
        y: pos[i].y + dirY * lengths[i],
      };
    }
  } else {
    const iterations = 14;
    for (let it = 0; it < iterations; it++) {
      pos[pos.length - 1] = { x: targetX, y: targetY };
      for (let i = pos.length - 2; i >= 0; i--) {
        const dx = pos[i].x - pos[i + 1].x;
        const dy = pos[i].y - pos[i + 1].y;
        const d = Math.hypot(dx, dy) || 1;
        pos[i] = {
          x: pos[i + 1].x + (dx / d) * lengths[i],
          y: pos[i + 1].y + (dy / d) * lengths[i],
        };
      }

      if (pinRoot) {
        pos[0] = { x: rootAnchor.x, y: rootAnchor.y };
        for (let i = 0; i < pos.length - 1; i++) {
          const dx = pos[i + 1].x - pos[i].x;
          const dy = pos[i + 1].y - pos[i].y;
          const d = Math.hypot(dx, dy) || 1;
          pos[i + 1] = {
            x: pos[i].x + (dx / d) * lengths[i],
            y: pos[i].y + (dy / d) * lengths[i],
          };
        }
      }

      if (Math.hypot(pos[pos.length - 1].x - targetX, pos[pos.length - 1].y - targetY) < 0.25) {
        break;
      }
    }
  }

  for (let i = 0; i < chain.length; i++) {
    const b = chain[i];
    const dx = pos[i].x - oldPos[i].x;
    const dy = pos[i].y - oldPos[i].y;
    b.x = pos[i].x;
    b.y = pos[i].y;
    translateSubtree(b.id, dx, dy);
  }

  return bones.map((b) => boneMap.get(b.id) || b);
}

// ============================================================================
// OBJECT-ADAPTED VISUAL MESH & SCISSOR LINE OVERLAYS
// ============================================================================

const REGION_MESH_PALETTE = [
  { fill: 'rgba(34, 211, 238, 0.055)', wire: 'rgba(56, 189, 248, 0.30)', edge: 'rgba(34, 211, 238, 0.90)' },
  { fill: 'rgba(251, 146, 60, 0.07)', wire: 'rgba(251, 146, 60, 0.34)', edge: 'rgba(251, 146, 60, 0.92)' },
  { fill: 'rgba(167, 139, 250, 0.07)', wire: 'rgba(167, 139, 250, 0.34)', edge: 'rgba(167, 139, 250, 0.92)' },
  { fill: 'rgba(52, 211, 153, 0.07)', wire: 'rgba(52, 211, 153, 0.34)', edge: 'rgba(52, 211, 153, 0.92)' },
];

export function drawBoneMeshOverlay(
  ctx: CanvasRenderingContext2D,
  meshes: PuppetMeshData[],
  bones: BoneNode[],
  canvasWidth: number,
  falloffPad = 22,
  falloffPower = 2.2
) {
  if (meshes.length === 0) return;
  const scaleFactor = Math.max(1, canvasWidth / 850);

  for (const mesh of meshes) {
    const tris = getEffectiveMeshTriangles(mesh);
    if (tris.length === 0) continue;

    const verts =
      bones.length > 0 && hasMovedBones(bones)
        ? computeDeformedMeshVertices(mesh, bones, falloffPad, falloffPower)
        : mesh.restVertices;

    const regCount = Math.max(1, mesh.regionCount || 1);

    ctx.save();

    // 1. Subtle region tint + interior wireframe per region
    for (let r = 0; r < regCount; r++) {
      const style = REGION_MESH_PALETTE[r % REGION_MESH_PALETTE.length];

      ctx.beginPath();
      for (let t = 0; t < tris.length; t++) {
        if (regCount > 1 && (mesh.triangleRegionIds[t] ?? 0) !== r) continue;
        const [i0, i1, i2] = tris[t];
        const p0 = verts[i0];
        const p1 = verts[i1];
        const p2 = verts[i2];
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.closePath();
      }
      ctx.fillStyle = style.fill;
      ctx.fill();
      ctx.lineWidth = 0.95 * scaleFactor;
      ctx.strokeStyle = style.wire;
      ctx.stroke();
    }

    // 2. Crisp silhouette contour edges around adapted object shape
    if (mesh.contourEdges.length > 0) {
      for (let r = 0; r < regCount; r++) {
        const style = REGION_MESH_PALETTE[r % REGION_MESH_PALETTE.length];
        ctx.beginPath();
        const contourVerts = new Set<number>();
        for (let eIdx = 0; eIdx < mesh.contourEdges.length; eIdx++) {
          const [a, b] = mesh.contourEdges[eIdx];
          if (regCount > 1 && (mesh.vertexRegionIds[a] ?? 0) !== r) continue;
          const pa = verts[a];
          const pb = verts[b];
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          contourVerts.add(a);
          contourVerts.add(b);
        }
        ctx.lineWidth = 2.0 * scaleFactor;
        ctx.lineCap = 'round';
        ctx.strokeStyle = style.edge;
        ctx.stroke();

        // Subtle contour grip nodes so artists can see precision snapping around the 2D silhouette
        if (contourVerts.size <= 320) {
          ctx.beginPath();
          const dotR = 1.65 * scaleFactor;
          for (const vIdx of contourVerts) {
            const pv = verts[vIdx];
            if (!pv) continue;
            ctx.moveTo(pv.x + dotR, pv.y);
            ctx.arc(pv.x, pv.y, dotR, 0, Math.PI * 2);
          }
          ctx.fillStyle = style.edge;
          ctx.globalAlpha = 0.85;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
    }

    // 3. Highlight scissor cut seams if object was divided
    if (mesh.cutSeamEdges && mesh.cutSeamEdges.length > 0) {
      ctx.beginPath();
      for (const [a, b] of mesh.cutSeamEdges) {
        const pa = verts[a];
        const pb = verts[b];
        if (!pa || !pb) continue;
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
      }
      ctx.lineWidth = 2.6 * scaleFactor;
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.94)';
      ctx.stroke();
    }

    ctx.restore();
  }
}

export function drawScissorCutOverlay(
  ctx: CanvasRenderingContext2D,
  start: Point,
  end: Point,
  canvasWidth: number,
  meshes?: PuppetMeshData[],
  bones?: BoneNode[]
) {
  const scaleFactor = Math.max(1, canvasWidth / 850);

  ctx.save();

  // Highlight triangles intersected by the current scissor cut preview line
  if (meshes && meshes.length > 0) {
    const abx = end.x - start.x;
    const aby = end.y - start.y;
    const lenSq = abx * abx + aby * aby;
    if (lenSq > 16) {
      const len = Math.sqrt(lenSq);
      const nx = -aby / len;
      const ny = abx / len;
      ctx.beginPath();
      for (const mesh of meshes) {
        const verts =
          bones && bones.length > 0 && hasMovedBones(bones)
            ? computeDeformedMeshVertices(mesh, bones)
            : mesh.restVertices;
        for (const [i0, i1, i2] of getEffectiveMeshTriangles(mesh)) {
          const p0 = verts[i0];
          const p1 = verts[i1];
          const p2 = verts[i2];
          const s0 = (p0.x - start.x) * nx + (p0.y - start.y) * ny;
          const s1 = (p1.x - start.x) * nx + (p1.y - start.y) * ny;
          const s2 = (p2.x - start.x) * nx + (p2.y - start.y) * ny;
          if ((s0 > 0 && s1 > 0 && s2 > 0) || (s0 < 0 && s1 < 0 && s2 < 0)) continue;
          const cx = (p0.x + p1.x + p2.x) / 3;
          const cy = (p0.y + p1.y + p2.y) / 3;
          const proj = ((cx - start.x) * abx + (cy - start.y) * aby) / lenSq;
          if (proj < -0.05 || proj > 1.05) continue;
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.closePath();
        }
      }
      ctx.fillStyle = 'rgba(251, 113, 133, 0.28)';
      ctx.fill();
    }
  }

  // Outer shadow line
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(end.x, end.y);
  ctx.lineWidth = 4.2 * scaleFactor;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.stroke();

  // Crisp dashed cut line
  ctx.beginPath();
  ctx.setLineDash([8 * scaleFactor, 5 * scaleFactor]);
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(end.x, end.y);
  ctx.lineWidth = 2.4 * scaleFactor;
  ctx.strokeStyle = '#fb7185';
  ctx.stroke();
  ctx.setLineDash([]);

  // Endpoints
  for (const pt of [start, end]) {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 6.5 * scaleFactor, 0, Math.PI * 2);
    ctx.fillStyle = '#fb7185';
    ctx.fill();
    ctx.lineWidth = 2 * scaleFactor;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  }

  ctx.restore();
}

export function drawBoneOverlay(
  ctx: CanvasRenderingContext2D,
  bones: BoneNode[],
  selectedBoneId: string | null,
  canvasWidth: number,
  ikMode = false,
  chainMode = false
) {
  if (bones.length === 0) return;

  const boneMap = new Map<string, BoneNode>();
  for (const b of bones) boneMap.set(b.id, b);

  const hasChildren = new Set<string>();
  for (const b of bones) {
    if (b.parentId) hasChildren.add(b.parentId);
  }

  const scaleFactor = Math.max(1, canvasWidth / 800);
  const lineW = 3.5 * scaleFactor;
  const jointR = 11 * scaleFactor;

  for (const b of bones) {
    if (!b.parentId) continue;
    const p = boneMap.get(b.parentId);
    if (!p) continue;

    ctx.save();
    ctx.strokeStyle = chainMode ? 'rgba(253, 224, 71, 0.92)' : 'rgba(255,255,255,0.92)';
    ctx.lineWidth = lineW + 3 * scaleFactor;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    ctx.strokeStyle = chainMode ? '#f59e0b' : ikMode ? '#0ea5e9' : '#2563eb';
    ctx.lineWidth = lineW;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  for (const b of bones) {
    const isRoot = b.parentId === null;
    const isSel = b.id === selectedBoneId;
    const isLeaf = !hasChildren.has(b.id);

    ctx.save();
    if ((ikMode || chainMode) && (isLeaf || isSel) && !isRoot) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, jointR * (isSel ? 1.65 : 1.45), 0, Math.PI * 2);
      ctx.strokeStyle = chainMode ? 'rgba(245, 158, 11, 0.88)' : 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 2 * scaleFactor;
      ctx.setLineDash([4 * scaleFactor, 3 * scaleFactor]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.beginPath();
    ctx.arc(b.x, b.y, jointR, 0, Math.PI * 2);
    ctx.fillStyle = isSel
      ? '#f59e0b'
      : isRoot
      ? '#10b981'
      : chainMode && isLeaf
      ? '#fb923c'
      : ikMode && isLeaf
      ? '#06b6d4'
      : '#3b82f6';
    ctx.fill();
    ctx.lineWidth = 2.5 * scaleFactor;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(b.x, b.y, jointR * 0.32, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    if (isSel && b.label) {
      const fontSize = Math.round(11 * scaleFactor);
      ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;
      const tw = ctx.measureText(b.label).width;
      const padX = 7 * scaleFactor;
      const boxW = tw + padX * 2;
      const boxH = fontSize + 8 * scaleFactor;
      const bx = b.x - boxW / 2;
      const by = b.y - jointR * 1.9 - boxH;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.strokeStyle = chainMode ? 'rgba(245, 158, 11, 0.85)' : 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1.2 * scaleFactor;
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 6 * scaleFactor);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.label, b.x, by + boxH / 2);
    }
    ctx.restore();
  }
}
