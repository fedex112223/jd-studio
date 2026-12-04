import { Point, Project, SelectionState } from '../types/animation';
import { registerBitmapCanvas } from './canvasRenderer';
import { captureLayerArtwork } from './transformMesh';

export type MeshGridSize = 3 | 4 | 5 | 6;
export type MeshWarpMode = 'vertex' | 'soft' | 'push';

export interface MeshWarpSession {
  layerId: string;
  sourceCanvas: HTMLCanvasElement;
  sourceWidth: number;
  sourceHeight: number;
  sourceBounds: { x: number; y: number; width: number; height: number };
  hadSelection: boolean;
  selection: SelectionState | null;
  gridSize: MeshGridSize;
  interactionMode: MeshWarpMode;
  pushRadius: number;
  /** Row-major gridSize x gridSize control points in canvas coordinates */
  points: Point[];
}

export function createInitialMeshPoints(
  bounds: { x: number; y: number; width: number; height: number },
  gridSize: MeshGridSize
): Point[] {
  const pts: Point[] = [];
  const denom = Math.max(1, gridSize - 1);
  for (let r = 0; r < gridSize; r++) {
    const v = r / denom;
    for (let c = 0; c < gridSize; c++) {
      const u = c / denom;
      pts.push({
        x: bounds.x + u * bounds.width,
        y: bounds.y + v * bounds.height,
      });
    }
  }
  return pts;
}

export function createMeshWarpSession(
  project: Project,
  frameIndex: number,
  preferredLayerId: string,
  selection: SelectionState | null,
  gridSize: MeshGridSize = 4
): MeshWarpSession | null {
  const captured = captureLayerArtwork(project, frameIndex, preferredLayerId, selection);
  if (!captured) return null;

  const diag = Math.hypot(captured.bounds.width, captured.bounds.height);
  const defaultPushRadius = Math.max(48, Math.min(240, Math.round(diag * 0.28)));

  return {
    layerId: captured.layerId,
    sourceCanvas: captured.canvas,
    sourceWidth: captured.bounds.width,
    sourceHeight: captured.bounds.height,
    sourceBounds: captured.bounds,
    hadSelection: captured.hadSelection,
    selection,
    gridSize,
    interactionMode: 'vertex',
    pushRadius: defaultPushRadius,
    points: createInitialMeshPoints(captured.bounds, gridSize),
  };
}

function catmullRomValue(v0: number, v1: number, v2: number, v3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * v1 +
      (-v0 + v2) * t +
      (2 * v0 - 5 * v1 + 4 * v2 - v3) * t2 +
      (-v0 + 3 * v1 - 3 * v2 + v3) * t3)
  );
}

function evalCatmullRomCurve(pts: Point[], u: number): Point {
  const n = pts.length;
  if (n === 0) return { x: 0, y: 0 };
  if (n === 1) return pts[0];
  const clamped = Math.max(0, Math.min(1, u));
  const scaled = clamped * (n - 1);
  const seg = Math.min(n - 2, Math.floor(scaled));
  const t = scaled - seg;

  const p1 = pts[seg];
  const p2 = pts[seg + 1];
  const p0 = seg > 0 ? pts[seg - 1] : { x: 2 * p1.x - p2.x, y: 2 * p1.y - p2.y };
  const p3 = seg + 2 < n ? pts[seg + 2] : { x: 2 * p2.x - p1.x, y: 2 * p2.y - p1.y };

  return {
    x: catmullRomValue(p0.x, p1.x, p2.x, p3.x, t),
    y: catmullRomValue(p0.y, p1.y, p2.y, p3.y, t),
  };
}

export function evalMeshWarpPoint(
  points: Point[],
  gridSize: MeshGridSize,
  u: number,
  v: number
): Point {
  const colSampled: Point[] = new Array(gridSize);
  for (let r = 0; r < gridSize; r++) {
    const rowSlice = points.slice(r * gridSize, (r + 1) * gridSize);
    colSampled[r] = evalCatmullRomCurve(rowSlice, u);
  }
  return evalCatmullRomCurve(colSampled, v);
}

export function resizeMeshWarpSession(
  session: MeshWarpSession,
  newGridSize: MeshGridSize
): MeshWarpSession {
  if (session.gridSize === newGridSize) return session;
  const newPoints: Point[] = [];
  const denom = Math.max(1, newGridSize - 1);
  for (let r = 0; r < newGridSize; r++) {
    const v = r / denom;
    for (let c = 0; c < newGridSize; c++) {
      const u = c / denom;
      newPoints.push(evalMeshWarpPoint(session.points, session.gridSize, u, v));
    }
  }
  return {
    ...session,
    gridSize: newGridSize,
    points: newPoints,
  };
}

export function applyMeshVertexDrag(
  session: MeshWarpSession,
  vertexIndex: number,
  delta: Point
): MeshWarpSession {
  const nextPoints = session.points.map((p) => ({ ...p }));
  const target = nextPoints[vertexIndex];
  if (!target) return session;

  if (session.interactionMode === 'soft') {
    const radius = Math.max(
      session.pushRadius,
      Math.max(session.sourceBounds.width, session.sourceBounds.height) * 0.42
    );
    for (let i = 0; i < nextPoints.length; i++) {
      const d = Math.hypot(nextPoints[i].x - target.x, nextPoints[i].y - target.y);
      if (d <= radius) {
        const w = i === vertexIndex ? 1 : Math.pow(1 - d / radius, 1.8) * 0.72;
        nextPoints[i].x += delta.x * w;
        nextPoints[i].y += delta.y * w;
      }
    }
  } else {
    target.x += delta.x;
    target.y += delta.y;
  }

  return { ...session, points: nextPoints };
}

export function applyMeshPushDrag(
  session: MeshWarpSession,
  cursor: Point,
  delta: Point
): MeshWarpSession {
  const radius = Math.max(24, session.pushRadius);
  const nextPoints = session.points.map((p) => {
    const d = Math.hypot(p.x - cursor.x, p.y - cursor.y);
    if (d >= radius) return p;
    const falloff = Math.pow(1 - d / radius, 1.5);
    return {
      x: p.x + delta.x * falloff,
      y: p.y + delta.y * falloff,
    };
  });
  return { ...session, points: nextPoints };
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

export function renderMeshWarpPreview(
  ctx: CanvasRenderingContext2D,
  session: MeshWarpSession
) {
  const subdiv = 20;
  const stride = subdiv + 1;
  const sw = session.sourceWidth;
  const sh = session.sourceHeight;

  const srcGrid: Point[] = new Array(stride * stride);
  const dstGrid: Point[] = new Array(stride * stride);

  for (let r = 0; r <= subdiv; r++) {
    const v = r / subdiv;
    for (let c = 0; c <= subdiv; c++) {
      const u = c / subdiv;
      const idx = r * stride + c;
      srcGrid[idx] = { x: u * sw, y: v * sh };
      dstGrid[idx] = evalMeshWarpPoint(session.points, session.gridSize, u, v);
    }
  }

  for (let r = 0; r < subdiv; r++) {
    for (let c = 0; c < subdiv; c++) {
      const i00 = r * stride + c;
      const i10 = i00 + 1;
      const i01 = i00 + stride;
      const i11 = i01 + 1;

      const s00 = srcGrid[i00];
      const s10 = srcGrid[i10];
      const s01 = srcGrid[i01];
      const s11 = srcGrid[i11];

      const d00 = dstGrid[i00];
      const d10 = dstGrid[i10];
      const d01 = dstGrid[i01];
      const d11 = dstGrid[i11];

      drawTexturedTriangle(
        ctx,
        session.sourceCanvas,
        s00.x, s00.y, s10.x, s10.y, s11.x, s11.y,
        d00.x, d00.y, d10.x, d10.y, d11.x, d11.y
      );
      drawTexturedTriangle(
        ctx,
        session.sourceCanvas,
        s00.x, s00.y, s11.x, s11.y, s01.x, s01.y,
        d00.x, d00.y, d11.x, d11.y, d01.x, d01.y
      );
    }
  }
}

export function bakeMeshWarpSession(
  project: Project,
  session: MeshWarpSession
): { dataUrl: string; canvas: HTMLCanvasElement } {
  const out = document.createElement('canvas');
  out.width = project.width;
  out.height = project.height;
  const ctx = out.getContext('2d');
  if (ctx) {
    renderMeshWarpPreview(ctx, session);
  }
  const dataUrl = out.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, out);
  return { dataUrl, canvas: out };
}

export function drawMeshWarpOverlay(
  ctx: CanvasRenderingContext2D,
  session: MeshWarpSession,
  canvasWidth: number,
  activeVertexIndex: number | null,
  pushCursor?: Point | null
) {
  const scaleFactor = Math.max(1, canvasWidth / 850);
  const lineW = 1.9 * scaleFactor;
  const handleR = Math.max(7, (session.gridSize >= 5 ? 8.5 : 10.5) * scaleFactor);
  const denom = Math.max(1, session.gridSize - 1);
  const steps = 20;

  ctx.save();

  // Horizontal spline lines
  for (let r = 0; r < session.gridSize; r++) {
    const v = r / denom;
    const isOuter = r === 0 || r === session.gridSize - 1;
    ctx.strokeStyle = isOuter ? 'rgba(20, 184, 166, 0.92)' : 'rgba(56, 189, 248, 0.65)';
    ctx.lineWidth = isOuter ? lineW * 1.25 : lineW * 0.9;
    ctx.beginPath();
    for (let s = 0; s <= steps; s++) {
      const pt = evalMeshWarpPoint(session.points, session.gridSize, s / steps, v);
      if (s === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
  }

  // Vertical spline lines
  for (let c = 0; c < session.gridSize; c++) {
    const u = c / denom;
    const isOuter = c === 0 || c === session.gridSize - 1;
    ctx.strokeStyle = isOuter ? 'rgba(20, 184, 166, 0.92)' : 'rgba(56, 189, 248, 0.65)';
    ctx.lineWidth = isOuter ? lineW * 1.25 : lineW * 0.9;
    ctx.beginPath();
    for (let s = 0; s <= steps; s++) {
      const pt = evalMeshWarpPoint(session.points, session.gridSize, u, s / steps);
      if (s === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
  }

  // Push mode brush ring
  if (session.interactionMode === 'push' && pushCursor) {
    ctx.save();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.2 * scaleFactor;
    ctx.setLineDash([6 * scaleFactor, 4 * scaleFactor]);
    ctx.beginPath();
    ctx.arc(pushCursor.x, pushCursor.y, session.pushRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Control nodes
  session.points.forEach((pt, idx) => {
    const r = Math.floor(idx / session.gridSize);
    const c = idx % session.gridSize;
    const isCorner =
      (r === 0 || r === session.gridSize - 1) && (c === 0 || c === session.gridSize - 1);
    const active = activeVertexIndex === idx;

    ctx.beginPath();
    ctx.arc(
      pt.x,
      pt.y,
      session.interactionMode === 'push' ? handleR * 0.65 : isCorner ? handleR * 1.08 : handleR,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = active
      ? '#f59e0b'
      : session.interactionMode === 'soft'
      ? '#0ea5e9'
      : '#14b8a6';
    ctx.fill();
    ctx.lineWidth = 2.2 * scaleFactor;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  });

  ctx.restore();
}
