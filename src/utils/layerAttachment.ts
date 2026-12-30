import {
  BoneNode,
  CanvasElement,
  Frame,
  FramePegPose,
  LayerAttachmentConfig,
  LayerLiveTransform,
  LayerMeta,
  LayerPegTransform,
  MeshCutLine,
  Point,
} from '../types/animation';
import { computeElementsBounds } from './materialManager';

export type AttachmentAffine2D = [number, number, number, number, number, number];

export interface RigidAffineDecomposition {
  tx: number;
  ty: number;
  rotationDeg: number;
  scaleX: number;
  scaleY: number;
}

export interface EvaluatedLiveTransform {
  offsetX: number;
  offsetY: number;
  rotation: number;
  scale: number;
  scaleX: number;
  scaleY: number;
}

export type LiveTransformEvaluator = (
  lt: LayerLiveTransform | undefined | null,
  timeSec: number
) => EvaluatedLiveTransform;

export interface TransformDeltaOverride {
  layerId: string;
  sourceBounds: { x: number; y: number; width: number; height: number };
  corners: [Point, Point, Point, Point];
  mode?: string;
  warpPoints?: Point[];
}

export interface FrameTransformDeltaEntry {
  rotDeg: number;
  scale: number;
}

export interface TransformQuadDelta {
  cx0: number;
  cy0: number;
  cx1: number;
  cy1: number;
  dx: number;
  dy: number;
  rotDeg: number;
  scaleX: number;
  scaleY: number;
}

export interface LayerRigContext {
  bones?: BoneNode[] | null;
  deformedLayerIds?: ReadonlySet<string> | string[] | null;
  cutLinesByLayer?: Record<string, MeshCutLine[]> | null;
  falloffPad?: number;
  falloffPower?: number;
}

export interface LayerAttachmentResult {
  matrix: AttachmentAffine2D;
  hasTransform: boolean;
  targetAnchorWorld: Point;
  childAnchorRef: Point;
  deltaX: number;
  deltaY: number;
  deltaRotDeg: number;
  scaleX: number;
  scaleY: number;
}

export interface EffectiveLayerElementsResult {
  elements: CanvasElement[];
  isHeldFromOtherFrame: boolean;
  sourceFrameIndex: number;
}

const IDENTITY_MATRIX: AttachmentAffine2D = [1, 0, 0, 1, 0, 0];

export function mulAffine(m1: AttachmentAffine2D, m2: AttachmentAffine2D): AttachmentAffine2D {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

export function invertAffine(m: AttachmentAffine2D): AttachmentAffine2D {
  const [a, b, c, d, e, f] = m;
  const det = a * d - b * c;
  if (!Number.isFinite(det) || Math.abs(det) < 1e-8) {
    return IDENTITY_MATRIX;
  }
  const invDet = 1 / det;
  const na = d * invDet;
  const nb = -b * invDet;
  const nc = -c * invDet;
  const nd = a * invDet;
  return [na, nb, nc, nd, -(na * e + nc * f), -(nb * e + nd * f)];
}

export function applyAffine(m: AttachmentAffine2D, x: number, y: number): Point {
  return {
    x: m[0] * x + m[2] * y + m[4],
    y: m[1] * x + m[3] * y + m[5],
  };
}

function makePivotTransformMatrix(
  pivotX: number,
  pivotY: number,
  offsetX: number,
  offsetY: number,
  rotationDeg: number,
  scaleX: number,
  scaleY: number
): AttachmentAffine2D {
  const rad = (rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const sx = Math.abs(scaleX) > 1e-4 ? scaleX : 1;
  const sy = Math.abs(scaleY) > 1e-4 ? scaleY : 1;
  const a = cos * sx;
  const b = sin * sx;
  const c = -sin * sy;
  const d = cos * sy;
  const tx = pivotX + offsetX;
  const ty = pivotY + offsetY;
  return [
    a,
    b,
    c,
    d,
    tx - (a * pivotX + c * pivotY),
    ty - (b * pivotX + d * pivotY),
  ];
}

function wrapAngleDeg(deg: number): number {
  let a = deg % 360;
  if (a > 180) a -= 360;
  if (a < -180) a += 360;
  return a;
}

function safeScaleRatio(curr: number, ref: number): number {
  const denom = Math.abs(ref) > 0.01 ? ref : 1;
  const raw = curr / denom;
  if (!Number.isFinite(raw)) return 1;
  return Math.max(0.05, Math.min(20, raw));
}

function isIdentityMatrix(m: AttachmentAffine2D): boolean {
  return (
    Math.abs(m[0] - 1) < 1e-4 &&
    Math.abs(m[1]) < 1e-4 &&
    Math.abs(m[2]) < 1e-4 &&
    Math.abs(m[3] - 1) < 1e-4 &&
    Math.abs(m[4]) < 0.02 &&
    Math.abs(m[5]) < 0.02
  );
}

/**
 * Pure fallback evaluator for live layer transforms (keeps this module DOM-free for node:test).
 * Callers in canvasRenderer pass evaluateLayerLiveTransform so custom-path loops match identically.
 */
function defaultEvaluateLiveTransform(
  lt: LayerLiveTransform | undefined | null,
  timeSec: number
): EvaluatedLiveTransform {
  if (!lt) {
    return { offsetX: 0, offsetY: 0, rotation: 0, scale: 1, scaleX: 1, scaleY: 1 };
  }
  let offsetX = lt.offsetX || 0;
  let offsetY = lt.offsetY || 0;
  let rotation = lt.rotation || 0;
  const scale = Math.max(0.08, lt.scale || 1);
  const scaleX = Math.max(0.08, lt.scaleX ?? 1);
  const scaleY = Math.max(0.08, lt.scaleY ?? 1);

  if (lt.motionLoop?.enabled && lt.motionLoop.mode !== 'none') {
    const spd = Math.max(0.15, lt.motionLoop.speed || 1);
    const t = timeSec * spd * 2.6;
    const ax = lt.motionLoop.amplitudeX ?? 32;
    const ay = lt.motionLoop.amplitudeY ?? 36;
    const rotAmt = lt.motionLoop.rotateAngle ?? 18;
    switch (lt.motionLoop.mode) {
      case 'vertical':
        offsetY += Math.sin(t) * ay;
        break;
      case 'horizontal':
        offsetX += Math.sin(t) * ax;
        break;
      case 'circle':
        offsetX += Math.cos(t) * ax;
        offsetY += Math.sin(t) * ay;
        break;
      case 'figure8':
        offsetX += Math.sin(t) * ax;
        offsetY += Math.sin(t * 2) * (ay * 0.68);
        break;
      case 'rotate':
        rotation += (timeSec * spd * 110) % 360;
        break;
      case 'swing':
        rotation += Math.sin(t) * rotAmt;
        break;
      default:
        break;
    }
  }
  return { offsetX, offsetY, rotation, scale, scaleX, scaleY };
}

function hasActiveLiveTransform(lt?: LayerLiveTransform | null): boolean {
  if (!lt) return false;
  return (
    Math.abs(lt.offsetX || 0) > 0.01 ||
    Math.abs(lt.offsetY || 0) > 0.01 ||
    Math.abs(lt.rotation || 0) > 0.01 ||
    Math.abs((lt.scale || 1) - 1) > 0.005 ||
    Math.abs((lt.scaleX ?? 1) - 1) > 0.005 ||
    Math.abs((lt.scaleY ?? 1) - 1) > 0.005 ||
    (Boolean(lt.motionLoop?.enabled) && lt.motionLoop.mode !== 'none')
  );
}

/**
 * Extracts rigid translation, rotation, and axis scale magnitudes from a 2D affine matrix,
 * eliminating shear so callers can preserve clean proportions during fixation.
 */
export function decomposeAffineRigid(m: AttachmentAffine2D): RigidAffineDecomposition {
  const [a, b, c, d, tx, ty] = m;
  const scaleX = Math.hypot(a, b) || 1;
  const scaleY = Math.hypot(c, d) || 1;
  const rotationDeg = (Math.atan2(b, a) * 180) / Math.PI;
  return {
    tx,
    ty,
    rotationDeg: Number.isFinite(rotationDeg) ? rotationDeg : 0,
    scaleX: Number.isFinite(scaleX) ? scaleX : 1,
    scaleY: Number.isFinite(scaleY) ? scaleY : 1,
  };
}

function rigHasMovedBones(bones?: BoneNode[] | null): boolean {
  if (!bones || bones.length === 0) return false;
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

function closestPointOnSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): { dist: number; cx: number; cy: number } {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const c1 = vx * wx + vy * wy;
  if (c1 <= 0) return { dist: Math.hypot(px - ax, py - ay), cx: ax, cy: ay };
  const c2 = vx * vx + vy * vy;
  if (c2 <= c1) return { dist: Math.hypot(px - bx, py - by), cx: bx, cy: by };
  const t = c1 / c2;
  const cx = ax + t * vx;
  const cy = ay + t * vy;
  return { dist: Math.hypot(px - cx, py - cy), cx, cy };
}

function rigSegmentsIntersect2D(a: Point, b: Point, c: Point, d: Point): boolean {
  const ccw = (p1: Point, p2: Point, p3: Point) =>
    (p3.y - p1.y) * (p2.x - p1.x) - (p2.y - p1.y) * (p3.x - p1.x);
  const d1 = ccw(a, b, c);
  const d2 = ccw(a, b, d);
  const d3 = ccw(c, d, a);
  const d4 = ccw(c, d, b);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

function isSeparatedByCutLines(p1: Point, p2: Point, cutLines?: MeshCutLine[] | null): boolean {
  if (!cutLines || cutLines.length === 0) return false;
  for (let i = 0; i < cutLines.length; i++) {
    if (rigSegmentsIntersect2D(p1, p2, cutLines[i].a, cutLines[i].b)) return true;
  }
  return false;
}

export function isLayerDeformedByRig(
  layerId: string,
  rigContext?: LayerRigContext | null
): boolean {
  if (!rigContext || !rigHasMovedBones(rigContext.bones)) return false;
  const ids = rigContext.deformedLayerIds;
  if (ids) {
    if (Array.isArray(ids)) return ids.includes(layerId);
    return ids.has(layerId);
  }
  return Boolean(rigContext.bones?.some((b) => b.layerId === layerId));
}

function resolveEffectiveRigContext(
  explicitRig?: LayerRigContext | null,
  allFrames?: Frame[] | null,
  frameIndex = 0
): LayerRigContext | null {
  if (explicitRig !== undefined) {
    return explicitRig && rigHasMovedBones(explicitRig.bones) ? explicitRig : null;
  }
  const f = allFrames && frameIndex >= 0 && frameIndex < allFrames.length ? allFrames[frameIndex] : null;
  if (!f || !rigHasMovedBones(f.rigBones)) return null;
  const idSet = new Set<string>(f.rigLayerIds || []);
  for (const b of f.rigBones || []) {
    if (b.layerId) idSet.add(b.layerId);
  }
  return {
    bones: f.rigBones,
    deformedLayerIds: idSet.size > 0 ? idSet : null,
    cutLinesByLayer: f.rigCutLinesByLayer ?? null,
    falloffPad: 12,
    falloffPower: 2.8,
  };
}

/**
 * Evaluates the local rigid+scale affine approximation of bone puppet/IK/chain deformation
 * at rest-space point (anchorX, anchorY) on a rigged layer (mirrors computeDeformedMeshVertices IDW math).
 */
export function computeLayerRigPointMatrix(
  layerId: string,
  anchorX: number,
  anchorY: number,
  rigContext?: LayerRigContext | null
): AttachmentAffine2D {
  if (!rigContext || !rigContext.bones || !isLayerDeformedByRig(layerId, rigContext)) {
    return IDENTITY_MATRIX;
  }
  const bones = rigContext.bones;
  const falloffPad = Math.max(1, rigContext.falloffPad ?? 12);
  const falloffPower = Math.max(0.5, rigContext.falloffPower ?? 2.8);
  const cutLines = rigContext.cutLinesByLayer?.[layerId];

  const boneMap = new Map<string, BoneNode>();
  for (const b of bones) boneMap.set(b.id, b);
  const hasOwnLayerBones = bones.some((b) => b.layerId === layerId);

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
    closestPt: Point;
  }

  const anchorPt: Point = { x: anchorX, y: anchorY };
  const allSegs: SegTransform[] = [];
  for (const b of bones) {
    if (!b.parentId) continue;
    const p = boneMap.get(b.parentId);
    if (!p) continue;
    if (
      typeof p.regionId === 'number' &&
      typeof b.regionId === 'number' &&
      p.regionId !== b.regionId
    ) {
      continue;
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
      const pMatch = p.layerId === layerId;
      const cMatch = b.layerId === layerId;
      if (pMatch && cMatch) layerWeight = 4.0;
      else if (pMatch || cMatch) layerWeight = 1.5;
      else layerWeight = 0.08;
    }

    const cp = closestPointOnSegment(anchorX, anchorY, p.restX, p.restY, b.restX, b.restY);
    allSegs.push({
      parent: p,
      child: b,
      rCos: Math.cos(-rAngle),
      rSin: Math.sin(-rAngle),
      cCos: Math.cos(cAngle),
      cSin: Math.sin(cAngle),
      stretch,
      perpScale,
      layerWeight,
      closestPt: { x: cp.cx, y: cp.cy },
    });
  }

  // Respect scissor cut lines so attachments on one separated limb/part don't pull from across the cut
  const sameSideSegs =
    cutLines && cutLines.length > 0
      ? allSegs.filter((s) => !isSeparatedByCutLines(anchorPt, s.closestPt, cutLines))
      : allSegs;
  const activeSegs = sameSideSegs.length > 0 ? sameSideSegs : allSegs;

  if (activeSegs.length === 0) {
    const sameSideBones =
      cutLines && cutLines.length > 0
        ? bones.filter((b) => !isSeparatedByCutLines(anchorPt, { x: b.restX, y: b.restY }, cutLines))
        : bones;
    const activeBones = sameSideBones.length > 0 ? sameSideBones : bones;
    let dx = 0;
    let dy = 0;
    if (activeBones.length === 1) {
      dx = activeBones[0].x - activeBones[0].restX;
      dy = activeBones[0].y - activeBones[0].restY;
    } else if (activeBones.length > 1) {
      let sumX = 0;
      let sumY = 0;
      let totalW = 0;
      for (const b of activeBones) {
        const d = Math.hypot(anchorX - b.restX, anchorY - b.restY);
        const w = (hasOwnLayerBones ? (b.layerId === layerId ? 4.0 : 0.08) : 1) / Math.pow(d + falloffPad, falloffPower);
        sumX += (b.x - b.restX) * w;
        sumY += (b.y - b.restY) * w;
        totalW += w;
      }
      dx = sumX / (totalW || 1);
      dy = sumY / (totalW || 1);
    }
    return [1, 0, 0, 1, dx, dy];
  }

  const evalDeformed = (qx: number, qy: number): Point => {
    let sumX = 0;
    let sumY = 0;
    let totalW = 0;
    for (let i = 0; i < activeSegs.length; i++) {
      const s = activeSegs[i];
      const d = closestPointOnSegment(qx, qy, s.parent.restX, s.parent.restY, s.child.restX, s.child.restY).dist;
      const w = s.layerWeight / Math.pow(d + falloffPad, falloffPower);
      const vx = qx - s.parent.restX;
      const vy = qy - s.parent.restY;
      const lx = (vx * s.rCos - vy * s.rSin) * s.stretch;
      const ly = (vx * s.rSin + vy * s.rCos) * s.perpScale;
      const tx = s.parent.x + (lx * s.cCos - ly * s.cSin);
      const ty = s.parent.y + (lx * s.cSin + ly * s.cCos);
      sumX += tx * w;
      sumY += ty * w;
      totalW += w;
    }
    const denom = totalW || 1;
    return { x: sumX / denom, y: sumY / denom };
  };

  const c0 = evalDeformed(anchorX, anchorY);
  const eps = 2;
  const cx = evalDeformed(anchorX + eps, anchorY);
  const cy = evalDeformed(anchorX, anchorY + eps);

  const ux = (cx.x - c0.x) / eps;
  const vx = (cx.y - c0.y) / eps;
  const uy = (cy.x - c0.x) / eps;
  const vy = (cy.y - c0.y) / eps;

  const scaleX = Math.max(0.05, Math.min(20, Math.hypot(ux, vx) || 1));
  const scaleY = Math.max(0.05, Math.min(20, Math.hypot(uy, vy) || 1));
  const e1x = ux / scaleX;
  const e1y = vx / scaleX;
  const e2x = uy / scaleY;
  const e2y = vy / scaleY;
  const cosR = (e1x + e2y) * 0.5;
  const sinR = (e1y - e2x) * 0.5;
  const rotDeg = (Math.atan2(sinR, cosR) * 180) / Math.PI;

  return makePivotTransformMatrix(
    anchorX,
    anchorY,
    c0.x - anchorX,
    c0.y - anchorY,
    Number.isFinite(rotDeg) ? rotDeg : 0,
    scaleX,
    scaleY
  );
}

/**
 * Extracts center displacement, rotation angle, and axis scales from an active TransformSession
 * (works for warp grid as well as free / uniform / perspective quad modes).
 */
export function computeTransformSessionDelta(session: {
  sourceBounds: { x: number; y: number; width: number; height: number };
  corners: [Point, Point, Point, Point];
  mode?: string;
  warpPoints?: Point[];
}): TransformQuadDelta {
  const sb = session.sourceBounds;
  const cx0 = sb.x + sb.width / 2;
  const cy0 = sb.y + sb.height / 2;

  let effCorners: [Point, Point, Point, Point] = session.corners;
  let cx1 = (effCorners[0].x + effCorners[1].x + effCorners[2].x + effCorners[3].x) / 4;
  let cy1 = (effCorners[0].y + effCorners[1].y + effCorners[2].y + effCorners[3].y) / 4;

  if (session.mode === 'warp' && session.warpPoints && session.warpPoints.length >= 4) {
    const g = Math.round(Math.sqrt(session.warpPoints.length));
    if (g * g === session.warpPoints.length && g >= 2) {
      effCorners = [
        session.warpPoints[0],
        session.warpPoints[g - 1],
        session.warpPoints[g * g - 1],
        session.warpPoints[(g - 1) * g],
      ];
      let sx = 0;
      let sy = 0;
      for (const p of session.warpPoints) {
        sx += p.x;
        sy += p.y;
      }
      cx1 = sx / session.warpPoints.length;
      cy1 = sy / session.warpPoints.length;
    }
  }

  const topX = effCorners[1].x - effCorners[0].x;
  const topY = effCorners[1].y - effCorners[0].y;
  const botX = effCorners[2].x - effCorners[3].x;
  const botY = effCorners[2].y - effCorners[3].y;
  const leftX = effCorners[3].x - effCorners[0].x;
  const leftY = effCorners[3].y - effCorners[0].y;
  const rightX = effCorners[2].x - effCorners[1].x;
  const rightY = effCorners[2].y - effCorners[1].y;

  const hx = (topX + botX) / 2;
  const hy = (topY + botY) / 2;
  const vx = (leftX + rightX) / 2;
  const vy = (leftY + rightY) / 2;

  const rotDeg = (Math.atan2(hy, hx) * 180) / Math.PI;
  const scaleX = safeScaleRatio(Math.hypot(hx, hy), Math.max(1, sb.width));
  const scaleY = safeScaleRatio(Math.hypot(vx, vy), Math.max(1, sb.height));

  return {
    cx0,
    cy0,
    cx1,
    cy1,
    dx: cx1 - cx0,
    dy: cy1 - cy0,
    rotDeg: Number.isFinite(rotDeg) ? rotDeg : 0,
    scaleX,
    scaleY,
  };
}

/**
 * Checks if attaching `childLayerId` to `candidateTargetId` would create a cycle
 * across either fixation links (`attachment.targetLayerId`) or Peg links (`peg.parentLayerId`).
 */
export function wouldCreateAttachmentCycle(
  layers: LayerMeta[],
  childLayerId: string,
  candidateTargetId: string | null | undefined
): boolean {
  if (!candidateTargetId) return false;
  if (candidateTargetId === childLayerId) return true;

  const map = new Map<string, LayerMeta>();
  for (const l of layers) map.set(l.id, l);

  const visited = new Set<string>();
  const stack: string[] = [candidateTargetId];

  while (stack.length > 0) {
    const currId = stack.pop()!;
    if (currId === childLayerId) return true;
    if (visited.has(currId)) continue;
    visited.add(currId);

    const curr = map.get(currId);
    if (!curr) continue;

    if (curr.attachment?.enabled && curr.attachment.targetLayerId) {
      stack.push(curr.attachment.targetLayerId);
    }
    if (curr.peg?.parentLayerId) {
      stack.push(curr.peg.parentLayerId);
    }
  }
  return false;
}

/**
 * Resolves the topmost fixation root layer for `layerId` whenever `moveTogether !== false`,
 * so moving or transforming any layer in a pinned assembly moves all pinned members together.
 */
export function resolveAttachmentGroupRoot(layerId: string, layers: LayerMeta[]): string {
  const map = new Map<string, LayerMeta>();
  for (const l of layers) map.set(l.id, l);

  let currId = layerId;
  const visited = new Set<string>();
  while (!visited.has(currId)) {
    visited.add(currId);
    const curr = map.get(currId);
    const att = curr?.attachment;
    if (!att || !att.enabled || !att.targetLayerId || att.moveTogether === false) {
      break;
    }
    if (!map.has(att.targetLayerId)) break;
    currId = att.targetLayerId;
  }
  return currId;
}

/**
 * Returns all layer IDs participating in the connected `moveTogether` fixation assembly containing `layerId`.
 */
export function getAttachmentGroupLayerIds(layerId: string, layers: LayerMeta[]): string[] {
  const rootId = resolveAttachmentGroupRoot(layerId, layers);
  const group: string[] = [rootId];
  const seen = new Set<string>([rootId]);

  let changed = true;
  while (changed) {
    changed = false;
    for (const l of layers) {
      if (seen.has(l.id)) continue;
      const att = l.attachment;
      if (att?.enabled && att.moveTogether !== false && seen.has(att.targetLayerId)) {
        seen.add(l.id);
        group.push(l.id);
        changed = true;
      }
    }
  }
  return group;
}

export function getLayerVisibleElements(
  elements: CanvasElement[] | undefined | null,
  layerId: string
): CanvasElement[] {
  if (!elements || elements.length === 0) return [];
  return elements.filter(
    (el) =>
      el.layerId === layerId &&
      !el.isEraser &&
      el.type !== 'erase-mask' &&
      !el.isInvisibleStroke
  );
}

/**
 * Returns the effective element array for rendering/replacing a layer on `currentFrameIndex`.
 * When a pinned layer has `holdFromRefFrame !== false` and no artwork on the current frame,
 * it automatically holds the artwork from `refFrameIndex` (or nearest populated frame).
 */
export function getEffectiveLayerElementsForFrame(
  layer: LayerMeta,
  currentElements: CanvasElement[],
  allFrames?: Frame[] | null,
  currentFrameIndex?: number
): EffectiveLayerElementsResult {
  const safeFrameIdx = typeof currentFrameIndex === 'number' ? currentFrameIndex : 0;
  const localVisible = getLayerVisibleElements(currentElements, layer.id);
  if (localVisible.length > 0 || !allFrames || allFrames.length === 0) {
    return {
      elements: currentElements,
      isHeldFromOtherFrame: false,
      sourceFrameIndex: safeFrameIdx,
    };
  }

  const att = layer.attachment;
  if (!att || !att.enabled || att.holdFromRefFrame === false) {
    return {
      elements: currentElements,
      isHeldFromOtherFrame: false,
      sourceFrameIndex: safeFrameIdx,
    };
  }

  const refIdx = att.refFrameIndex;
  if (refIdx >= 0 && refIdx < allFrames.length && refIdx !== safeFrameIdx) {
    const refEls = allFrames[refIdx].elements;
    if (getLayerVisibleElements(refEls, layer.id).length > 0) {
      return {
        elements: refEls,
        isHeldFromOtherFrame: true,
        sourceFrameIndex: refIdx,
      };
    }
  }

  for (let i = Math.min(safeFrameIdx - 1, allFrames.length - 1); i >= 0; i--) {
    const fEls = allFrames[i].elements;
    if (getLayerVisibleElements(fEls, layer.id).length > 0) {
      return {
        elements: fEls,
        isHeldFromOtherFrame: true,
        sourceFrameIndex: i,
      };
    }
  }

  for (let i = Math.max(0, safeFrameIdx + 1); i < allFrames.length; i++) {
    const fEls = allFrames[i].elements;
    if (getLayerVisibleElements(fEls, layer.id).length > 0) {
      return {
        elements: fEls,
        isHeldFromOtherFrame: true,
        sourceFrameIndex: i,
      };
    }
  }

  return {
    elements: currentElements,
    isHeldFromOtherFrame: false,
    sourceFrameIndex: safeFrameIdx,
  };
}

function getTargetCenterOnFrame(
  targetLayer: LayerMeta,
  elements: CanvasElement[] | undefined | null,
  allFrames: Frame[] | null | undefined,
  frameIndex: number,
  width: number,
  height: number
): Point | null {
  const effective = getEffectiveLayerElementsForFrame(
    targetLayer,
    elements || [],
    allFrames,
    frameIndex
  );
  const visibleEls = getLayerVisibleElements(effective.elements, targetLayer.id);
  const bounds = computeElementsBounds(visibleEls);
  if (bounds) {
    return { x: bounds.cx, y: bounds.cy };
  }
  return { x: width / 2, y: height / 2 };
}

function computeLayerPegChainMatrix(
  layerId: string,
  layers: LayerMeta[],
  width: number,
  height: number,
  framePegPoses?: Record<string, FramePegPose> | null
): AttachmentAffine2D {
  const map = new Map<string, LayerMeta>();
  for (const l of layers) map.set(l.id, l);

  const chainRev: LayerMeta[] = [];
  const visited = new Set<string>();
  let curr = map.get(layerId);
  while (curr && !visited.has(curr.id)) {
    visited.add(curr.id);
    chainRev.push(curr);
    const parentId = curr.peg?.parentLayerId;
    curr = parentId ? map.get(parentId) : undefined;
  }
  const chain = chainRev.reverse();

  let matrix: AttachmentAffine2D = IDENTITY_MATRIX;
  for (const l of chain) {
    const base = l.peg;
    const pose = framePegPoses?.[l.id];
    const eff: LayerPegTransform = {
      parentLayerId: base?.parentLayerId ?? null,
      pivotX: base?.pivotX,
      pivotY: base?.pivotY,
      offsetX: pose ? pose.offsetX : (base?.offsetX ?? 0),
      offsetY: pose ? pose.offsetY : (base?.offsetY ?? 0),
      rotation: pose ? pose.rotation : (base?.rotation ?? 0),
      scaleX: pose ? pose.scaleX : (base?.scaleX ?? 1),
      scaleY: pose ? pose.scaleY : (base?.scaleY ?? 1),
    };
    const isNonIdentity =
      Math.abs(eff.offsetX) > 0.01 ||
      Math.abs(eff.offsetY) > 0.01 ||
      Math.abs(eff.rotation) > 0.01 ||
      Math.abs(eff.scaleX - 1) > 0.002 ||
      Math.abs(eff.scaleY - 1) > 0.002;
    if (isNonIdentity) {
      const px = eff.pivotX ?? width / 2;
      const py = eff.pivotY ?? height / 2;
      matrix = mulAffine(
        matrix,
        makePivotTransformMatrix(px, py, eff.offsetX, eff.offsetY, eff.rotation, eff.scaleX, eff.scaleY)
      );
    }
  }
  return matrix;
}

function computeLayerLiveMatrix(
  layer: LayerMeta,
  width: number,
  height: number,
  liveTimeSec: number,
  evaluator: LiveTransformEvaluator
): AttachmentAffine2D {
  if (!hasActiveLiveTransform(layer.liveTransform)) {
    return IDENTITY_MATRIX;
  }
  const customPivot =
    layer.liveTransform?.motionLoop?.mode === 'custom-path'
      ? layer.liveTransform.motionLoop.customPathPivot
      : undefined;
  const cx = customPivot ? customPivot.x : width / 2;
  const cy = customPivot ? customPivot.y : height / 2;
  const evalT = evaluator(layer.liveTransform, liveTimeSec);
  return makePivotTransformMatrix(
    cx,
    cy,
    evalT.offsetX,
    evalT.offsetY,
    evalT.rotation,
    evalT.scale * evalT.scaleX,
    evalT.scale * evalT.scaleY
  );
}

function computeLayerCombinedWorldMatrix(
  layerId: string,
  layers: LayerMeta[],
  elements: CanvasElement[],
  width: number,
  height: number,
  framePegPoses: Record<string, FramePegPose> | null | undefined,
  liveTimeSec: number,
  allFrames: Frame[] | null | undefined,
  frameIndex: number,
  evaluator: LiveTransformEvaluator,
  visited: Set<string>,
  transformOverride?: TransformDeltaOverride | null,
  frameTransformDeltas?: Record<string, FrameTransformDeltaEntry> | null,
  rigContext?: LayerRigContext | null
): AttachmentAffine2D {
  const layer = layers.find((l) => l.id === layerId);
  if (!layer) return IDENTITY_MATRIX;

  const attachInfo = computeLayerAttachmentMatrixInternal(
    layer,
    layers,
    elements,
    width,
    height,
    framePegPoses,
    liveTimeSec,
    allFrames,
    frameIndex,
    evaluator,
    visited,
    transformOverride,
    frameTransformDeltas,
    rigContext
  );
  const pegM = computeLayerPegChainMatrix(layer.id, layers, width, height, framePegPoses);
  const liveM = computeLayerLiveMatrix(layer, width, height, liveTimeSec, evaluator);

  let localM: AttachmentAffine2D = IDENTITY_MATRIX;

  // Apply committed transform rotations/scales recorded on this frame around layer center
  const frameDelta = frameTransformDeltas?.[layer.id];
  if (
    frameDelta &&
    (Math.abs(frameDelta.rotDeg) > 0.01 || Math.abs((frameDelta.scale || 1) - 1) > 0.002)
  ) {
    const eff = getEffectiveLayerElementsForFrame(layer, elements, allFrames, frameIndex);
    const bounds = computeElementsBounds(getLayerVisibleElements(eff.elements, layer.id));
    const px = bounds ? bounds.cx : width / 2;
    const py = bounds ? bounds.cy : height / 2;
    const sc = Math.max(0.05, frameDelta.scale || 1);
    localM = makePivotTransformMatrix(px, py, 0, 0, frameDelta.rotDeg, sc, sc);
  }

  // Apply live in-progress Transformar / Malla session matrix
  if (transformOverride && transformOverride.layerId === layer.id) {
    const delta = computeTransformSessionDelta(transformOverride);
    const overrideM = makePivotTransformMatrix(
      delta.cx0,
      delta.cy0,
      delta.dx,
      delta.dy,
      delta.rotDeg,
      delta.scaleX,
      delta.scaleY
    );
    localM = mulAffine(overrideM, localM);
  }

  return mulAffine(mulAffine(mulAffine(attachInfo.matrix, pegM), liveM), localM);
}

function computeLayerAttachmentMatrixInternal(
  layer: LayerMeta,
  layers: LayerMeta[],
  currentElements: CanvasElement[],
  width: number,
  height: number,
  framePegPoses: Record<string, FramePegPose> | null | undefined,
  liveTimeSec: number,
  allFrames: Frame[] | null | undefined,
  currentFrameIndex: number,
  evaluator: LiveTransformEvaluator,
  visited: Set<string>,
  transformOverride?: TransformDeltaOverride | null,
  frameTransformDeltas?: Record<string, FrameTransformDeltaEntry> | null,
  rigContext?: LayerRigContext | null
): LayerAttachmentResult {
  const att = layer.attachment;
  const emptyResult: LayerAttachmentResult = {
    matrix: IDENTITY_MATRIX,
    hasTransform: false,
    targetAnchorWorld: { x: width / 2, y: height / 2 },
    childAnchorRef: { x: width / 2, y: height / 2 },
    deltaX: 0,
    deltaY: 0,
    deltaRotDeg: 0,
    scaleX: 1,
    scaleY: 1,
  };

  if (!att || !att.enabled || !att.targetLayerId) return emptyResult;
  if (visited.has(layer.id) || visited.has(att.targetLayerId)) return emptyResult;

  const targetLayer = layers.find((l) => l.id === att.targetLayerId);
  if (!targetLayer) return emptyResult;

  const nextVisited = new Set(visited);
  nextVisited.add(layer.id);

  const currRigCtx = resolveEffectiveRigContext(rigContext, allFrames, currentFrameIndex);
  const childIsRigDeformed = isLayerDeformedByRig(layer.id, currRigCtx);
  const targetIsRigDeformed = !childIsRigDeformed && isLayerDeformedByRig(targetLayer.id, currRigCtx);

  const refFrameIdx =
    allFrames && att.refFrameIndex >= 0 && att.refFrameIndex < allFrames.length
      ? att.refFrameIndex
      : currentFrameIndex;
  const refFrame = allFrames && allFrames[refFrameIdx] ? allFrames[refFrameIdx] : null;
  const refRigCtx =
    refFrame && !childIsRigDeformed
      ? resolveEffectiveRigContext(undefined, allFrames, refFrameIdx)
      : null;

  // Determine exact rest-space anchor on targetLayer (for localized bone/IK sampling on limbs/head)
  let rigAnchorRestLocal: Point = {
    x: att.targetLocalX,
    y: att.targetLocalY,
  };
  const hasDedicatedAnchor =
    Math.hypot(att.targetLocalX - att.refTargetCenterX, att.targetLocalY - att.refTargetCenterY) > 1;
  if (targetIsRigDeformed && !hasDedicatedAnchor) {
    const childEffRef = getEffectiveLayerElementsForFrame(
      layer,
      refFrame ? refFrame.elements : currentElements,
      allFrames,
      refFrameIdx
    );
    const childVisRef = getLayerVisibleElements(childEffRef.elements, layer.id);
    const childBoundsRef = computeElementsBounds(childVisRef);
    if (childBoundsRef) {
      rigAnchorRestLocal = { x: childBoundsRef.cx, y: childBoundsRef.cy };
    }
  }

  // 1) Reference world state from attach time
  let pRefWorld: Point;
  let refRotDeg: number;
  let refScaleX: number;
  let refScaleY: number;

  if (targetIsRigDeformed && typeof att.refAnchorWorldX === 'number' && typeof att.refAnchorWorldY === 'number') {
    pRefWorld = { x: att.refAnchorWorldX, y: att.refAnchorWorldY };
    refRotDeg = att.refAnchorRotDeg ?? att.refTargetRotDeg ?? 0;
    refScaleX = att.refAnchorScaleX ?? att.refTargetScaleX ?? 1;
    refScaleY = att.refAnchorScaleY ?? att.refTargetScaleY ?? 1;
  } else if (
    !targetIsRigDeformed &&
    typeof att.refWorldCenterX === 'number' &&
    typeof att.refWorldCenterY === 'number'
  ) {
    pRefWorld = { x: att.refWorldCenterX, y: att.refWorldCenterY };
    refRotDeg = att.refTargetRotDeg ?? 0;
    refScaleX = att.refTargetScaleX ?? 1;
    refScaleY = att.refTargetScaleY ?? 1;
  } else {
    const refElements = refFrame ? refFrame.elements : currentElements;
    const refPegPoses = refFrame ? refFrame.pegPoses : framePegPoses;
    const refTime = att.refLiveTimeSec ?? 0;

    const mTargetRefBase = computeLayerCombinedWorldMatrix(
      targetLayer.id,
      layers,
      refElements,
      width,
      height,
      refPegPoses,
      refTime,
      allFrames,
      refFrameIdx,
      evaluator,
      nextVisited,
      null,
      refFrame?.frameTransformDeltaByLayer,
      refRigCtx
    );
    const samplePtRef = targetIsRigDeformed
      ? rigAnchorRestLocal
      : { x: att.refTargetCenterX, y: att.refTargetCenterY };
    const mRigRef = targetIsRigDeformed
      ? computeLayerRigPointMatrix(targetLayer.id, samplePtRef.x, samplePtRef.y, refRigCtx)
      : IDENTITY_MATRIX;
    const mTargetRefFull = mulAffine(mTargetRefBase, mRigRef);
    pRefWorld = applyAffine(mTargetRefFull, samplePtRef.x, samplePtRef.y);
    const decRef = decomposeAffineRigid(mTargetRefFull);
    refRotDeg = decRef.rotationDeg;
    refScaleX = decRef.scaleX;
    refScaleY = decRef.scaleY;
  }

  // 2) Current frame state of target layer (including Pegs, liveTransform, Transformar, and active Rig bones!)
  const currFrameDeltas =
    frameTransformDeltas ??
    (allFrames && allFrames[currentFrameIndex]
      ? allFrames[currentFrameIndex].frameTransformDeltaByLayer
      : null);

  const effRigForParent = childIsRigDeformed ? null : currRigCtx;
  const mTargetCurrBase = computeLayerCombinedWorldMatrix(
    targetLayer.id,
    layers,
    currentElements,
    width,
    height,
    framePegPoses,
    liveTimeSec,
    allFrames,
    currentFrameIndex,
    evaluator,
    nextVisited,
    transformOverride,
    currFrameDeltas,
    effRigForParent
  );

  // 3) Frame-by-frame artwork displacement of target elements
  const targetEffectiveCurr = getEffectiveLayerElementsForFrame(
    targetLayer,
    currentElements,
    allFrames,
    currentFrameIndex
  );
  const targetCurrVisible = getLayerVisibleElements(targetEffectiveCurr.elements, targetLayer.id);
  const currBounds = computeElementsBounds(targetCurrVisible);

  const deltaElemX = currBounds ? currBounds.cx - att.refTargetCenterX : 0;
  const deltaElemY = currBounds ? currBounds.cy - att.refTargetCenterY : 0;

  const samplePtCurr: Point = targetIsRigDeformed
    ? { x: rigAnchorRestLocal.x + deltaElemX, y: rigAnchorRestLocal.y + deltaElemY }
    : { x: att.refTargetCenterX + deltaElemX, y: att.refTargetCenterY + deltaElemY };

  const mRigCurr = targetIsRigDeformed
    ? computeLayerRigPointMatrix(targetLayer.id, samplePtCurr.x, samplePtCurr.y, currRigCtx)
    : IDENTITY_MATRIX;
  const mTargetCurr = mulAffine(mTargetCurrBase, mRigCurr);

  const pCurrWorld = applyAffine(mTargetCurr, samplePtCurr.x, samplePtCurr.y);
  const decCurr = decomposeAffineRigid(mTargetCurr);

  const manualOffsetX = att.offsetX ?? 0;
  const manualOffsetY = att.offsetY ?? 0;

  // Weld pivot around the point in child-local space that aligns with pRefWorld after manualOffset
  const childPivotLocal: Point = {
    x: pRefWorld.x - manualOffsetX,
    y: pRefWorld.y - manualOffsetY,
  };
  const anchorTarget: Point = att.followPosition ? pCurrWorld : pRefWorld;

  const dx = anchorTarget.x - childPivotLocal.x;
  const dy = anchorTarget.y - childPivotLocal.y;

  const dRotDeg = att.followRotation ? wrapAngleDeg(decCurr.rotationDeg - refRotDeg) : 0;

  let sx = 1;
  let sy = 1;
  if (att.followScale) {
    const rawSX = safeScaleRatio(decCurr.scaleX, refScaleX);
    const rawSY = safeScaleRatio(decCurr.scaleY, refScaleY);
    if (att.preserveAspect !== false) {
      const uniform = Math.sqrt(Math.max(0.0025, rawSX * rawSY));
      sx = uniform;
      sy = uniform;
    } else {
      sx = rawSX;
      sy = rawSY;
    }
  }

  // Welded rigid matrix: M(p) = anchorTarget + R(dRotDeg) * S(sx, sy) * (p - childPivotLocal)
  const matrix = makePivotTransformMatrix(
    childPivotLocal.x,
    childPivotLocal.y,
    dx,
    dy,
    dRotDeg,
    sx,
    sy
  );
  const hasTransform = !isIdentityMatrix(matrix);

  return {
    matrix,
    hasTransform,
    targetAnchorWorld: pCurrWorld,
    childAnchorRef: pRefWorld,
    deltaX: dx,
    deltaY: dy,
    deltaRotDeg: dRotDeg,
    scaleX: sx,
    scaleY: sy,
  };
}

/**
 * Computes the distortion-free world transform matrix for a pinned layer at the given frame & time.
 * Tracks frame-by-frame artwork displacement, Peg hierarchies, liveTransform motion loops,
 * active Transformar sessions, committed frame transforms, and active Rig bones / IK / body motion.
 */
export function computeLayerAttachmentMatrix(
  layer: LayerMeta,
  layers: LayerMeta[],
  currentElements: CanvasElement[],
  width: number,
  height: number,
  framePegPoses?: Record<string, FramePegPose> | null,
  liveTimeSec = 0,
  allFrames?: Frame[] | null,
  currentFrameIndex = 0,
  evaluateLiveTransform?: LiveTransformEvaluator,
  transformOverride?: TransformDeltaOverride | null,
  frameTransformDeltas?: Record<string, FrameTransformDeltaEntry> | null,
  rigContext?: LayerRigContext | null
): LayerAttachmentResult {
  return computeLayerAttachmentMatrixInternal(
    layer,
    layers,
    currentElements,
    width,
    height,
    framePegPoses,
    liveTimeSec,
    allFrames,
    currentFrameIndex,
    evaluateLiveTransform ?? defaultEvaluateLiveTransform,
    new Set<string>(),
    transformOverride,
    frameTransformDeltas,
    rigContext
  );
}

/**
 * Computes the union rest-space bounding box of an entire connected fixation assembly
 * in the root layer's pre-liveTransform coordinate system so Mover Obj. wraps every pinned part.
 */
export function computeAttachmentGroupWorldBounds(
  rootLayerId: string,
  layers: LayerMeta[],
  elements: CanvasElement[],
  width: number,
  height: number,
  framePegPoses?: Record<string, FramePegPose> | null,
  liveTimeSec = 0,
  allFrames?: Frame[] | null,
  currentFrameIndex = 0,
  evaluateLiveTransform?: LiveTransformEvaluator,
  frameTransformDeltas?: Record<string, FrameTransformDeltaEntry> | null,
  rigContext?: LayerRigContext | null
): { x: number; y: number; width: number; height: number } | null {
  const evaluator = evaluateLiveTransform ?? defaultEvaluateLiveTransform;
  const effRigCtx = resolveEffectiveRigContext(rigContext, allFrames, currentFrameIndex);
  const groupIds = getAttachmentGroupLayerIds(rootLayerId, layers);
  const rootLayer = layers.find((l) => l.id === rootLayerId);
  if (!rootLayer) return null;

  const rootLiveM = computeLayerLiveMatrix(rootLayer, width, height, liveTimeSec, evaluator);
  const invRootLiveM = invertAffine(rootLiveM);

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const id of groupIds) {
    const layer = layers.find((l) => l.id === id);
    if (!layer || !layer.visible) continue;
    const eff = getEffectiveLayerElementsForFrame(layer, elements, allFrames, currentFrameIndex);
    const vis = getLayerVisibleElements(eff.elements, id);
    const b = computeElementsBounds(vis);
    if (!b) continue;

    const worldM = computeLayerCombinedWorldMatrix(
      id,
      layers,
      elements,
      width,
      height,
      framePegPoses,
      liveTimeSec,
      allFrames,
      currentFrameIndex,
      evaluator,
      new Set<string>(),
      null,
      frameTransformDeltas,
      effRigCtx
    );
    const rigM = isLayerDeformedByRig(id, effRigCtx)
      ? computeLayerRigPointMatrix(id, b.cx, b.cy, effRigCtx)
      : IDENTITY_MATRIX;
    const restM = mulAffine(invRootLiveM, mulAffine(worldM, rigM));
    const corners: [number, number][] = [
      [b.minX, b.minY],
      [b.maxX, b.minY],
      [b.maxX, b.maxY],
      [b.minX, b.maxY],
    ];
    for (const [cx, cy] of corners) {
      const p = applyAffine(restM, cx, cy);
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
  }

  if (!Number.isFinite(minX) || !Number.isFinite(maxX)) return null;
  return {
    x: minX,
    y: minY,
    width: Math.max(8, maxX - minX),
    height: Math.max(8, maxY - minY),
  };
}

/**
 * Creates a zero-jump fixation configuration anchored to the target layer's current frame state.
 */
export function createLayerAttachmentConfig(params: {
  layers: LayerMeta[];
  childLayerId: string;
  targetLayerId: string;
  width: number;
  height: number;
  frames: Frame[];
  currentFrameIndex: number;
  liveTimeSec?: number;
  preserveAspect?: boolean;
  holdFromRefFrame?: boolean;
  moveTogether?: boolean;
  followPosition?: boolean;
  followRotation?: boolean;
  followScale?: boolean;
  evaluateLiveTransform?: LiveTransformEvaluator;
  rigContext?: LayerRigContext | null;
}): LayerAttachmentConfig | null {
  const {
    layers,
    childLayerId,
    targetLayerId,
    width,
    height,
    frames,
    currentFrameIndex,
    liveTimeSec = 0,
    preserveAspect = true,
    holdFromRefFrame = true,
    moveTogether = true,
    followPosition = true,
    followRotation = true,
    followScale = true,
    evaluateLiveTransform,
    rigContext,
  } = params;

  if (wouldCreateAttachmentCycle(layers, childLayerId, targetLayerId)) {
    return null;
  }

  const targetLayer = layers.find((l) => l.id === targetLayerId);
  const childLayer = layers.find((l) => l.id === childLayerId);
  if (!targetLayer || !childLayer) return null;

  const currFrame = frames[currentFrameIndex];
  const currElements = currFrame?.elements || [];

  const targetCenter =
    getTargetCenterOnFrame(targetLayer, currElements, frames, currentFrameIndex, width, height) || {
      x: width / 2,
      y: height / 2,
    };

  const evaluator = evaluateLiveTransform ?? defaultEvaluateLiveTransform;
  const effRigCtx = resolveEffectiveRigContext(rigContext, frames, currentFrameIndex);
  const mTargetAtAttach = computeLayerCombinedWorldMatrix(
    targetLayer.id,
    layers,
    currElements,
    width,
    height,
    currFrame?.pegPoses,
    liveTimeSec,
    frames,
    currentFrameIndex,
    evaluator,
    new Set<string>(),
    null,
    currFrame?.frameTransformDeltaByLayer,
    effRigCtx
  );

  // Sample localized target anchor under child's center when child has artwork
  const childEffective = getEffectiveLayerElementsForFrame(
    childLayer,
    currElements,
    frames,
    currentFrameIndex
  );
  const childVisible = getLayerVisibleElements(childEffective.elements, childLayer.id);
  const childBounds = computeElementsBounds(childVisible);
  let anchorLocal: Point = targetCenter;
  if (childBounds) {
    const mChildAtAttach = computeLayerCombinedWorldMatrix(
      childLayer.id,
      layers,
      currElements,
      width,
      height,
      currFrame?.pegPoses,
      liveTimeSec,
      frames,
      currentFrameIndex,
      evaluator,
      new Set<string>(),
      null,
      currFrame?.frameTransformDeltaByLayer,
      effRigCtx
    );
    const childWorldPt = applyAffine(mChildAtAttach, childBounds.cx, childBounds.cy);
    anchorLocal = applyAffine(invertAffine(mTargetAtAttach), childWorldPt.x, childWorldPt.y);
  }

  const targetRigged = isLayerDeformedByRig(targetLayer.id, effRigCtx);
  if (targetRigged) {
    const posedLocal = anchorLocal;
    let restGuess = posedLocal;
    for (let iter = 0; iter < 3; iter++) {
      const mRigGuess = computeLayerRigPointMatrix(
        targetLayer.id,
        restGuess.x,
        restGuess.y,
        effRigCtx
      );
      if (isIdentityMatrix(mRigGuess)) break;
      restGuess = applyAffine(invertAffine(mRigGuess), posedLocal.x, posedLocal.y);
    }
    anchorLocal = restGuess;
  }

  const mRigAtCenter = targetRigged
    ? computeLayerRigPointMatrix(targetLayer.id, targetCenter.x, targetCenter.y, effRigCtx)
    : IDENTITY_MATRIX;
  const mTargetCenterFull = mulAffine(mTargetAtAttach, mRigAtCenter);
  const worldCenter = applyAffine(mTargetCenterFull, targetCenter.x, targetCenter.y);
  const decAtAttach = decomposeAffineRigid(mTargetCenterFull);

  const mRigAtAnchor = targetRigged
    ? computeLayerRigPointMatrix(targetLayer.id, anchorLocal.x, anchorLocal.y, effRigCtx)
    : IDENTITY_MATRIX;
  const mTargetAnchorFull = mulAffine(mTargetAtAttach, mRigAtAnchor);
  const worldAnchor = applyAffine(mTargetAnchorFull, anchorLocal.x, anchorLocal.y);
  const decAnchorAtAttach = decomposeAffineRigid(mTargetAnchorFull);

  return {
    enabled: true,
    targetLayerId,
    targetLocalX: anchorLocal.x,
    targetLocalY: anchorLocal.y,
    refTargetCenterX: targetCenter.x,
    refTargetCenterY: targetCenter.y,
    refWorldCenterX: worldCenter.x,
    refWorldCenterY: worldCenter.y,
    refTargetRotDeg: decAtAttach.rotationDeg,
    refTargetScaleX: decAtAttach.scaleX,
    refTargetScaleY: decAtAttach.scaleY,
    refAnchorWorldX: worldAnchor.x,
    refAnchorWorldY: worldAnchor.y,
    refAnchorRotDeg: decAnchorAtAttach.rotationDeg,
    refAnchorScaleX: decAnchorAtAttach.scaleX,
    refAnchorScaleY: decAnchorAtAttach.scaleY,
    refFrameIndex: currentFrameIndex,
    refLiveTimeSec: liveTimeSec,
    followPosition,
    followRotation,
    followScale,
    preserveAspect,
    holdFromRefFrame,
    moveTogether,
    offsetX: 0,
    offsetY: 0,
  };
}

/**
 * Removes dangling fixation references when a layer is deleted so remaining layers stay clean.
 */
export function clearBrokenAttachmentsOnLayerDelete(
  layers: LayerMeta[],
  deletedLayerId: string
): LayerMeta[] {
  return layers.map((l) => {
    if (l.attachment?.targetLayerId === deletedLayerId) {
      return { ...l, attachment: null };
    }
    return l;
  });
}

/**
 * Computes the exact layer -> world affine transform applied during canvas rendering
 * (`attachment * peg * liveTransform`, optionally prefixed by multiplane parallax).
 */
export function computeLayerRenderTransformMatrix(params: {
  layerId: string;
  layers: LayerMeta[];
  elements: CanvasElement[];
  width: number;
  height: number;
  framePegPoses?: Record<string, FramePegPose> | null;
  liveTimeSec?: number;
  allFrames?: Frame[] | null;
  currentFrameIndex?: number;
  evaluateLiveTransform?: LiveTransformEvaluator;
  transformOverride?: TransformDeltaOverride | null;
  frameTransformDeltas?: Record<string, FrameTransformDeltaEntry> | null;
  multiplanePrefix?: { offsetX: number; offsetY: number; scale: number } | null;
  includeLiveTransform?: boolean;
  rigContext?: LayerRigContext | null;
}): AttachmentAffine2D {
  const {
    layerId,
    layers,
    elements,
    width,
    height,
    framePegPoses,
    liveTimeSec = 0,
    allFrames,
    currentFrameIndex = 0,
    evaluateLiveTransform,
    transformOverride,
    frameTransformDeltas,
    multiplanePrefix,
    includeLiveTransform = true,
    rigContext,
  } = params;

  const layer = layers.find((l) => l.id === layerId);
  if (!layer) return IDENTITY_MATRIX;

  const evaluator = evaluateLiveTransform ?? defaultEvaluateLiveTransform;
  let matrix: AttachmentAffine2D = IDENTITY_MATRIX;

  if (multiplanePrefix) {
    const mpScale = Math.abs(multiplanePrefix.scale) > 1e-4 ? multiplanePrefix.scale : 1;
    matrix = mulAffine(
      matrix,
      makePivotTransformMatrix(
        width / 2,
        height / 2,
        multiplanePrefix.offsetX,
        multiplanePrefix.offsetY,
        0,
        mpScale,
        mpScale
      )
    );
  }

  if (layer.attachment?.enabled && layer.attachment.targetLayerId) {
    const resolvedDeltas =
      frameTransformDeltas ??
      (allFrames && typeof currentFrameIndex === 'number'
        ? allFrames[currentFrameIndex]?.frameTransformDeltaByLayer
        : null);
    const attachInfo = computeLayerAttachmentMatrixInternal(
      layer,
      layers,
      elements,
      width,
      height,
      framePegPoses,
      liveTimeSec,
      allFrames,
      currentFrameIndex,
      evaluator,
      new Set<string>(),
      transformOverride,
      resolvedDeltas,
      rigContext
    );
    if (attachInfo.hasTransform) {
      matrix = mulAffine(matrix, attachInfo.matrix);
    }
  }

  const pegM = computeLayerPegChainMatrix(layer.id, layers, width, height, framePegPoses);
  if (!isIdentityMatrix(pegM)) {
    matrix = mulAffine(matrix, pegM);
  }

  if (includeLiveTransform) {
    const liveM = computeLayerLiveMatrix(layer, width, height, liveTimeSec, evaluator);
    if (!isIdentityMatrix(liveM)) {
      matrix = mulAffine(matrix, liveM);
    }
  }

  return matrix;
}

export function computeLayerParentTransformMatrix(params: {
  layerId: string;
  layers: LayerMeta[];
  elements: CanvasElement[];
  width: number;
  height: number;
  framePegPoses?: Record<string, FramePegPose> | null;
  liveTimeSec?: number;
  allFrames?: Frame[] | null;
  currentFrameIndex?: number;
  evaluateLiveTransform?: LiveTransformEvaluator;
  transformOverride?: TransformDeltaOverride | null;
  frameTransformDeltas?: Record<string, FrameTransformDeltaEntry> | null;
  multiplanePrefix?: { offsetX: number; offsetY: number; scale: number } | null;
  rigContext?: LayerRigContext | null;
}): AttachmentAffine2D {
  return computeLayerRenderTransformMatrix({ ...params, includeLiveTransform: false });
}

export function isAttachmentMatrixIdentity(m: AttachmentAffine2D | null | undefined): boolean {
  if (!m) return true;
  return isIdentityMatrix(m);
}

/**
 * Maps a canvas-world pointer coordinate into a layer's local drawing coordinate space.
 */
export function worldToLayerLocalPoint(
  worldPt: Point,
  layerMatrix: AttachmentAffine2D
): Point {
  if (isIdentityMatrix(layerMatrix)) return worldPt;
  return applyAffine(invertAffine(layerMatrix), worldPt.x, worldPt.y);
}

/**
 * Maps a layer-local drawing coordinate back into canvas-world space (for cursor rings / overlays).
 */
export function layerLocalToWorldPoint(
  localPt: Point,
  layerMatrix: AttachmentAffine2D
): Point {
  if (isIdentityMatrix(layerMatrix)) return localPt;
  return applyAffine(layerMatrix, localPt.x, localPt.y);
}

/**
 * Transforms a layer-local rectangle into its 4 world-space corner points.
 */
export function computeLayerElementWorldRectCorners(
  rect: { x: number; y: number; width: number; height: number },
  layerMatrix: AttachmentAffine2D
): [Point, Point, Point, Point] {
  return [
    applyAffine(layerMatrix, rect.x, rect.y),
    applyAffine(layerMatrix, rect.x + rect.width, rect.y),
    applyAffine(layerMatrix, rect.x + rect.width, rect.y + rect.height),
    applyAffine(layerMatrix, rect.x, rect.y + rect.height),
  ];
}

/**
 * Places a material or imported image centered in visible canvas-world space,
 * converted into the target layer's local space with safe size compensation.
 */
export function computeMaterialLocalPlacement(params: {
  canvasWidth: number;
  canvasHeight: number;
  itemWidth: number;
  itemHeight: number;
  layerMatrix: AttachmentAffine2D;
  maxFraction?: number;
  fitMode?: 'fit' | 'original';
  scale?: number;
}): { x: number; y: number; width: number; height: number; baseWidth: number; baseHeight: number } {
  const {
    canvasWidth,
    canvasHeight,
    itemWidth,
    itemHeight,
    layerMatrix,
    maxFraction = 0.45,
    fitMode = 'fit',
    scale = 1,
  } = params;

  const safeW = Number.isFinite(itemWidth) && itemWidth > 0 ? itemWidth : 220;
  const safeH = Number.isFinite(itemHeight) && itemHeight > 0 ? itemHeight : 220;
  const dec = decomposeAffineRigid(layerMatrix);
  const layerScale = Math.max(0.08, Math.min(12, Math.sqrt(Math.max(0.01, dec.scaleX * dec.scaleY))));

  let baseW = safeW;
  let baseH = safeH;
  if (fitMode === 'fit') {
    const maxDim = Math.max(48, Math.min(canvasWidth, canvasHeight) * maxFraction);
    const renderedW = safeW * layerScale;
    const renderedH = safeH * layerScale;
    const fitScale =
      renderedW > maxDim || renderedH > maxDim
        ? Math.min(maxDim / renderedW, maxDim / renderedH)
        : 1 / Math.max(1, layerScale);
    const clampedFit = Math.max(0.05, Math.min(2.5 / layerScale, fitScale));
    baseW = Math.max(16, Math.round(safeW * clampedFit));
    baseH = Math.max(16, Math.round(safeH * clampedFit));
  }

  const initScale = Math.max(0.1, Math.min(3.5, scale));
  const w = Math.max(12, Math.round(baseW * initScale));
  const h = Math.max(12, Math.round(baseH * initScale));

  const localCenter = worldToLayerLocalPoint(
    { x: canvasWidth / 2, y: canvasHeight / 2 },
    layerMatrix
  );

  return {
    x: Math.round(localCenter.x - w / 2),
    y: Math.round(localCenter.y - h / 2),
    width: w,
    height: h,
    baseWidth: baseW,
    baseHeight: baseH,
  };
}

/**
 * Computes the local-space scratch canvas rectangle needed to render a transformed layer
 * without clipping strokes or materials placed across the visible world canvas.
 * Returns exact `{ x: 0, y: 0, width, height }` when the layer transform is identity.
 */
export function computeLayerScratchBounds(
  canvasWidth: number,
  canvasHeight: number,
  layerMatrix: AttachmentAffine2D,
  maxPadPx = 1536
): { x: number; y: number; width: number; height: number; isExpanded: boolean } {
  if (isIdentityMatrix(layerMatrix)) {
    return { x: 0, y: 0, width: canvasWidth, height: canvasHeight, isExpanded: false };
  }
  const inv = invertAffine(layerMatrix);
  const corners = [
    applyAffine(inv, 0, 0),
    applyAffine(inv, canvasWidth, 0),
    applyAffine(inv, canvasWidth, canvasHeight),
    applyAffine(inv, 0, canvasHeight),
  ];

  let minX = 0;
  let minY = 0;
  let maxX = canvasWidth;
  let maxY = canvasHeight;

  for (const pt of corners) {
    if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
    minX = Math.min(minX, pt.x);
    minY = Math.min(minY, pt.y);
    maxX = Math.max(maxX, pt.x);
    maxY = Math.max(maxY, pt.y);
  }

  const clampedMinX = Math.max(-maxPadPx, Math.floor(minX) - 16);
  const clampedMinY = Math.max(-maxPadPx, Math.floor(minY) - 16);
  const clampedMaxX = Math.min(canvasWidth + maxPadPx, Math.ceil(maxX) + 16);
  const clampedMaxY = Math.min(canvasHeight + maxPadPx, Math.ceil(maxY) + 16);

  // Only expand when the visible world viewport actually reaches outside [0..W, 0..H]
  const needExpand =
    minX < -0.5 || minY < -0.5 || maxX > canvasWidth + 0.5 || maxY > canvasHeight + 0.5;
  if (!needExpand) {
    return { x: 0, y: 0, width: canvasWidth, height: canvasHeight, isExpanded: false };
  }

  return {
    x: clampedMinX,
    y: clampedMinY,
    width: Math.max(canvasWidth, clampedMaxX - clampedMinX),
    height: Math.max(canvasHeight, clampedMaxY - clampedMinY),
    isExpanded: true,
  };
}
