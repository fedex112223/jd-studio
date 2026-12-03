import { BoneNode, Project } from '../types/animation';
import { drawElement } from './canvasRenderer';

export interface PuppetMeshData {
  sourceCanvas: HTMLCanvasElement;
  layerId: string;
  bounds: { x: number; y: number; width: number; height: number };
  cols: number;
  rows: number;
  restVertices: { x: number; y: number }[];
  activeCells: boolean[];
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

  const w = project.width;
  const h = project.height;

  // Choose preferred layer if it has elements, otherwise pick first visible layer with elements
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

  const sourceCanvas = document.createElement('canvas');
  sourceCanvas.width = w;
  sourceCanvas.height = h;
  const sCtx = sourceCanvas.getContext('2d');
  if (!sCtx) return null;

  for (const el of layerEls) {
    drawElement(sCtx, el);
  }

  const imgData = sCtx.getImageData(0, 0, w, h).data;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (imgData[(y * w + x) * 4 + 3] > 6) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return null;

  const pad = 12;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(w - 1, maxX + pad);
  maxY = Math.min(h - 1, maxY + pad);

  const bw = Math.max(16, maxX - minX + 1);
  const bh = Math.max(16, maxY - minY + 1);

  const cols = 14;
  const rows = 14;
  const restVertices: { x: number; y: number }[] = [];

  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      restVertices.push({
        x: minX + (c / cols) * bw,
        y: minY + (r / rows) * bh,
      });
    }
  }

  // Mark which cells actually contain artwork pixels
  const activeCells: boolean[] = new Array(cols * rows).fill(false);
  for (let r = 0; r < rows; r++) {
    const y0 = Math.max(0, Math.floor(minY + (r / rows) * bh));
    const y1 = Math.min(h - 1, Math.ceil(minY + ((r + 1) / rows) * bh));
    for (let c = 0; c < cols; c++) {
      const x0 = Math.max(0, Math.floor(minX + (c / cols) * bw));
      const x1 = Math.min(w - 1, Math.ceil(minX + ((c + 1) / cols) * bw));
      let hasInk = false;
      for (let py = y0; py <= y1 && !hasInk; py += 2) {
        for (let px = x0; px <= x1; px += 2) {
          if (imgData[(py * w + px) * 4 + 3] > 6) {
            hasInk = true;
            break;
          }
        }
      }
      activeCells[r * cols + c] = hasInk;
    }
  }

  return {
    sourceCanvas,
    layerId: targetLayerId,
    bounds: { x: minX, y: minY, width: bw, height: bh },
    cols,
    rows,
    restVertices,
    activeCells,
  };
}

function drawTexturedTriangle(
  ctx: CanvasRenderingContext2D,
  img: HTMLCanvasElement,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  u2: number,
  v2: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
) {
  const du1 = u1 - u0;
  const dv1 = v1 - v0;
  const du2 = u2 - u0;
  const dv2 = v2 - v0;
  const det = du1 * dv2 - du2 * dv1;
  if (Math.abs(det) < 1e-4) return;

  const dx1 = x1 - x0;
  const dy1 = y1 - y0;
  const dx2 = x2 - x0;
  const dy2 = y2 - y0;

  const a = (dx1 * dv2 - dx2 * dv1) / det;
  const b = (dy1 * dv2 - dy2 * dv1) / det;
  const c = (du1 * dx2 - du2 * dx1) / det;
  const d = (du1 * dy2 - du2 * dy1) / det;
  const e = x0 - a * u0 - c * v0;
  const f = y0 - b * u0 - d * v0;

  // Slightly expand clip triangle around centroid by 0.65px to avoid seam gaps
  const cx = (x0 + x1 + x2) / 3;
  const cy = (y0 + y1 + y2) / 3;
  const expand = (px: number, py: number) => {
    const vx = px - cx;
    const vy = py - cy;
    const len = Math.hypot(vx, vy) || 1;
    return [px + (vx / len) * 0.65, py + (vy / len) * 0.65];
  };
  const [ex0, ey0] = expand(x0, y0);
  const [ex1, ey1] = expand(x1, y1);
  const [ex2, ey2] = expand(x2, y2);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(ex0, ey0);
  ctx.lineTo(ex1, ey1);
  ctx.lineTo(ex2, ey2);
  ctx.closePath();
  ctx.clip();
  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

export function renderDeformedPuppet(
  ctx: CanvasRenderingContext2D,
  mesh: PuppetMeshData,
  bones: BoneNode[],
  falloffPad = 22,
  falloffPower = 2.2
) {
  if (bones.length === 0) {
    ctx.drawImage(mesh.sourceCanvas, 0, 0);
    return;
  }

  const boneMap = new Map<string, BoneNode>();
  for (const b of bones) boneMap.set(b.id, b);

  // Build segments (parent -> child)
  const segments: { parent: BoneNode; child: BoneNode }[] = [];
  for (const b of bones) {
    if (b.parentId) {
      const p = boneMap.get(b.parentId);
      if (p) segments.push({ parent: p, child: b });
    }
  }

  // Compute deformed positions for every vertex
  const deformed: { x: number; y: number }[] = new Array(mesh.restVertices.length);

  if (segments.length === 0) {
    // Only 1 root bone: simple translation
    const root = bones[0];
    const dx = root.x - root.restX;
    const dy = root.y - root.restY;
    for (let i = 0; i < mesh.restVertices.length; i++) {
      deformed[i] = {
        x: mesh.restVertices[i].x + dx,
        y: mesh.restVertices[i].y + dy,
      };
    }
  } else {
    // Precompute segment transforms
    const segTransforms = segments.map(({ parent, child }) => {
      const rdx = child.restX - parent.restX;
      const rdy = child.restY - parent.restY;
      const rLen = Math.hypot(rdx, rdy) || 1;
      const rAngle = Math.atan2(rdy, rdx);

      const cdx = child.x - parent.x;
      const cdy = child.y - parent.y;
      const cLen = Math.hypot(cdx, cdy) || 1;
      const cAngle = Math.atan2(cdy, cdx);

      const dAngle = cAngle - rAngle;
      const stretch = Math.max(0.65, Math.min(1.5, cLen / rLen));

      return {
        parent,
        child,
        cos: Math.cos(dAngle),
        sin: Math.sin(dAngle),
        rCos: Math.cos(-rAngle),
        rSin: Math.sin(-rAngle),
        cCos: Math.cos(cAngle),
        cSin: Math.sin(cAngle),
        stretch,
      };
    });

    for (let i = 0; i < mesh.restVertices.length; i++) {
      const v = mesh.restVertices[i];
      let sumX = 0;
      let sumY = 0;
      let totalW = 0;

      for (const s of segTransforms) {
        const d = distToSegment(
          v.x,
          v.y,
          s.parent.restX,
          s.parent.restY,
          s.child.restX,
          s.child.restY
        );
        const w = 1 / Math.pow(d + falloffPad, falloffPower);

        // Local coords in bone rest frame
        const vx = v.x - s.parent.restX;
        const vy = v.y - s.parent.restY;
        const lx = (vx * s.rCos - vy * s.rSin) * s.stretch;
        const ly = vx * s.rSin + vy * s.rCos;

        // World coords in bone deformed frame
        const tx = s.parent.x + (lx * s.cCos - ly * s.cSin);
        const ty = s.parent.y + (lx * s.cSin + ly * s.cCos);

        sumX += tx * w;
        sumY += ty * w;
        totalW += w;
      }

      deformed[i] = {
        x: sumX / (totalW || 1),
        y: sumY / (totalW || 1),
      };
    }
  }

  // Render active triangles
  const cols = mesh.cols;
  const rows = mesh.rows;
  const stride = cols + 1;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!mesh.activeCells[r * cols + c]) continue;

      const i00 = r * stride + c;
      const i10 = i00 + 1;
      const i01 = i00 + stride;
      const i11 = i01 + 1;

      const u00 = mesh.restVertices[i00];
      const u10 = mesh.restVertices[i10];
      const u01 = mesh.restVertices[i01];
      const u11 = mesh.restVertices[i11];

      const d00 = deformed[i00];
      const d10 = deformed[i10];
      const d01 = deformed[i01];
      const d11 = deformed[i11];

      drawTexturedTriangle(
        ctx,
        mesh.sourceCanvas,
        u00.x, u00.y, u10.x, u10.y, u11.x, u11.y,
        d00.x, d00.y, d10.x, d10.y, d11.x, d11.y
      );
      drawTexturedTriangle(
        ctx,
        mesh.sourceCanvas,
        u00.x, u00.y, u11.x, u11.y, u01.x, u01.y,
        d00.x, d00.y, d11.x, d11.y, d01.x, d01.y
      );
    }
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
    renderDeformedPuppet(ctx, mesh, bones, falloffPad, falloffPower);
  }
  return { dataUrl: out.toDataURL('image/png'), canvas: out };
}

export function drawBoneOverlay(
  ctx: CanvasRenderingContext2D,
  bones: BoneNode[],
  selectedBoneId: string | null,
  canvasWidth: number
) {
  if (bones.length === 0) return;

  const boneMap = new Map<string, BoneNode>();
  for (const b of bones) boneMap.set(b.id, b);

  const scaleFactor = Math.max(1, canvasWidth / 800);
  const lineW = 3.5 * scaleFactor;
  const jointR = 11 * scaleFactor;

  // Draw bone lines connecting child -> parent
  for (const b of bones) {
    if (!b.parentId) continue;
    const p = boneMap.get(b.parentId);
    if (!p) continue;

    // Outer white halo
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = lineW + 3 * scaleFactor;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    // Inner bone segment
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = lineW;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  // Draw joint nodes
  for (const b of bones) {
    const isRoot = b.parentId === null;
    const isSel = b.id === selectedBoneId;

    ctx.save();
    ctx.beginPath();
    ctx.arc(b.x, b.y, jointR, 0, Math.PI * 2);
    ctx.fillStyle = isSel ? '#f59e0b' : isRoot ? '#10b981' : '#3b82f6';
    ctx.fill();
    ctx.lineWidth = 2.5 * scaleFactor;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    // Center dot
    ctx.beginPath();
    ctx.arc(b.x, b.y, jointR * 0.32, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
  }
}
