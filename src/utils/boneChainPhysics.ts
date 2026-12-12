import { BodyPresetId, BoneNode, Point, Project } from '../types/animation';
import {
  BODY_JOINT_LABELS,
  detectDrawnBody,
  evaluateBodyPresetPose,
} from './bodyDetector';
import {
  captureLayerPuppetMesh,
  captureMultiLayerPuppetMeshes,
  PuppetMeshData,
} from './bonePuppet';

export type AnchorPinMode = 'free' | 'hip' | 'feet';
export type AutoRigStyle = 'auto' | 'biped' | 'chain' | 'quadruped';

export interface ChainInertiaConfig {
  enabled: boolean;
  inertia: number; // 0..1 (momentum & follow-through lag)
  stiffness: number; // 0..1 (rest-pose shape preservation)
  damping: number; // 0.65..0.94 (velocity decay per tick)
  anchorMode: AnchorPinMode;
}

export interface BonePhysicsMemory {
  velById: Record<string, { vx: number; vy: number }>;
  lastTargetId: string | null;
  lastTargetX: number;
  lastTargetY: number;
  lastDragDelta: { dx: number; dy: number };
  settleTicks: number;
}

export function createBonePhysicsMemory(): BonePhysicsMemory {
  return {
    velById: {},
    lastTargetId: null,
    lastTargetX: 0,
    lastTargetY: 0,
    lastDragDelta: { dx: 0, dy: 0 },
    settleTicks: 0,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Estimates which bones act as pinned anchors given anchorMode.
 */
function resolveAnchorBoneIds(bones: BoneNode[], anchorMode: AnchorPinMode, grabbedId: string): Set<string> {
  const pinned = new Set<string>();
  if (anchorMode === 'free' || bones.length === 0) return pinned;

  if (anchorMode === 'hip') {
    for (const b of bones) {
      const lbl = normalizeText(b.label || b.id);
      if (b.parentId === null || lbl.includes('hip') || lbl.includes('cadera') || lbl.includes('raiz')) {
        if (b.id !== grabbedId) pinned.add(b.id);
      }
    }
    return pinned;
  }

  // 'feet' mode: pin feet bones if present, otherwise lowest 1-2 leaf bones in rest pose
  for (const b of bones) {
    const lbl = normalizeText(b.label || b.id);
    if (lbl.includes('foot') || lbl.includes('pie') || lbl.includes('pata tras')) {
      if (b.id !== grabbedId) pinned.add(b.id);
    }
  }
  if (pinned.size === 0) {
    const hasChild = new Set<string>();
    for (const b of bones) {
      if (b.parentId) hasChild.add(b.parentId);
    }
    const leaves = bones
      .filter((b) => !hasChild.has(b.id) && b.id !== grabbedId)
      .sort((a, b) => b.restY - a.restY);
    if (leaves[0]) pinned.add(leaves[0].id);
    if (leaves[1] && Math.abs(leaves[1].restY - leaves[0].restY) < 48) {
      pinned.add(leaves[1].id);
    }
  }
  return pinned;
}

interface GraphEdge {
  aIdx: number;
  bIdx: number;
  restLen: number;
  restVecX: number;
  restVecY: number;
}

function buildSkeletonTopology(bones: BoneNode[], targetBoneId: string) {
  const n = bones.length;
  const idxById = new Map<string, number>();
  for (let i = 0; i < n; i++) idxById.set(bones[i].id, i);

  const adj: number[][] = Array.from({ length: n }, () => []);
  const edges: GraphEdge[] = [];

  for (let i = 0; i < n; i++) {
    const b = bones[i];
    if (!b.parentId) continue;
    const pIdx = idxById.get(b.parentId);
    if (pIdx === undefined || pIdx === i) continue;
    const p = bones[pIdx];
    if (
      b.regionId !== undefined &&
      p.regionId !== undefined &&
      (b.layerId || '') === (p.layerId || '') &&
      b.regionId !== p.regionId
    ) {
      continue;
    }
    const rdx = b.restX - p.restX;
    const rdy = b.restY - p.restY;
    const restLen = Math.max(4, Math.hypot(rdx, rdy));
    adj[pIdx].push(i);
    adj[i].push(pIdx);
    edges.push({
      aIdx: pIdx,
      bIdx: i,
      restLen,
      restVecX: rdx,
      restVecY: rdy,
    });
  }

  // BFS outward from grabbed targetBoneId so edges propagate naturally from dragged limb -> body -> trailing limbs
  const startIdx = idxById.get(targetBoneId) ?? 0;
  const hopDist = new Int32Array(n).fill(999);
  const bfsOrder: number[] = [];
  const bfsParentEdge: { driver: number; follower: number; restLen: number }[] = [];
  const queue: number[] = [startIdx];
  hopDist[startIdx] = 0;

  let head = 0;
  while (head < queue.length) {
    const u = queue[head++];
    bfsOrder.push(u);
    for (const v of adj[u]) {
      if (hopDist[v] > hopDist[u] + 1) {
        hopDist[v] = hopDist[u] + 1;
        const bu = bones[u];
        const bv = bones[v];
        const restLen = Math.max(4, Math.hypot(bv.restX - bu.restX, bv.restY - bu.restY));
        bfsParentEdge.push({ driver: u, follower: v, restLen });
        queue.push(v);
      }
    }
  }

  return { n, idxById, startIdx, hopDist, bfsOrder, bfsParentEdge, edges };
}

/**
 * Estimates average rigid rotation (cos, sin) of the grabbed sub-neighborhood relative to rest pose
 * so stiffness preserves believable body posture without snapping rigidly to canvas orientation.
 */
function estimateBodyRotation(
  bones: BoneNode[],
  posX: Float64Array,
  posY: Float64Array,
  hopDist?: Int32Array
): { cos: number; sin: number } {
  let sumCos = 0;
  let sumSin = 0;
  let weightSum = 0;
  const byId = new Map<string, number>();
  bones.forEach((b, idx) => byId.set(b.id, idx));

  for (let i = 0; i < bones.length; i++) {
    if (hopDist && hopDist[i] >= 999) continue;
    const b = bones[i];
    if (!b.parentId) continue;
    const pIdx = byId.get(b.parentId);
    if (pIdx === undefined) continue;
    if (hopDist && hopDist[pIdx] >= 999) continue;
    const p = bones[pIdx];
    const rdx = b.restX - p.restX;
    const rdy = b.restY - p.restY;
    const rLen = Math.hypot(rdx, rdy);
    const cdx = posX[i] - posX[pIdx];
    const cdy = posY[i] - posY[pIdx];
    const cLen = Math.hypot(cdx, cdy);
    if (rLen < 3 || cLen < 3) continue;

    const rAng = Math.atan2(rdy, rdx);
    const cAng = Math.atan2(cdy, cdx);
    let dAng = cAng - rAng;
    while (dAng > Math.PI) dAng -= Math.PI * 2;
    while (dAng < -Math.PI) dAng += Math.PI * 2;

    // Weight core bones higher so arms flapping don't flip torso frame
    const lbl = normalizeText(b.label || b.id);
    const w = lbl.includes('chest') || lbl.includes('pecho') || lbl.includes('torso') ? 2.5 : 0.7;
    sumCos += Math.cos(dAng) * w;
    sumSin += Math.sin(dAng) * w;
    weightSum += w;
  }

  if (weightSum < 0.01) return { cos: 1, sin: 0 };
  const ang = Math.atan2(sumSin / weightSum, sumCos / weightSum);
  return { cos: Math.cos(ang), sin: Math.sin(ang) };
}

/**
 * Real-time Chain Drag + Inertia solver.
 * Grabbing any bone (e.g., an arm or hand) pulls connected bones sequentially in chain
 * while preserving rest segment lengths and simulating secondary momentum/inertia lag.
 */
export function solveChainInertiaDrag(
  bones: BoneNode[],
  targetBoneId: string,
  targetX: number,
  targetY: number,
  config: ChainInertiaConfig,
  memory: BonePhysicsMemory
): BoneNode[] {
  if (bones.length === 0) return bones;

  const { n, startIdx, hopDist, bfsParentEdge, edges } = buildSkeletonTopology(bones, targetBoneId);
  const pinnedIds = resolveAnchorBoneIds(bones, config.anchorMode, targetBoneId);

  const posX = new Float64Array(n);
  const posY = new Float64Array(n);
  const oldX = new Float64Array(n);
  const oldY = new Float64Array(n);

  for (let i = 0; i < n; i++) {
    posX[i] = bones[i].x;
    posY[i] = bones[i].y;
    oldX[i] = bones[i].x;
    oldY[i] = bones[i].y;
  }

  const dragDx = targetX - oldX[startIdx];
  const dragDy = targetY - oldY[startIdx];
  const dragSpeed = Math.hypot(dragDx, dragDy);

  if (memory.lastTargetId === targetBoneId && dragSpeed > 0.1) {
    memory.lastDragDelta = { dx: dragDx, dy: dragDy };
  }
  memory.lastTargetId = targetBoneId;
  memory.lastTargetX = targetX;
  memory.lastTargetY = targetY;
  memory.settleTicks = 0;

  const inertia = clamp(config.inertia, 0, 1);
  const stiffness = clamp(config.stiffness, 0.05, 0.95);
  const damping = clamp(config.damping, 0.55, 0.94);

  // 1. Apply momentum carryover to trailing bones BEFORE constraint projection
  const momentumScale = 0.25 + inertia * 0.72;
  for (let i = 0; i < n; i++) {
    if (i === startIdx || hopDist[i] >= 999) continue;
    const b = bones[i];
    if (pinnedIds.has(b.id)) continue;
    const prevVel = memory.velById[b.id];
    if (prevVel) {
      const hopWeight = clamp(0.45 + Math.min(4, hopDist[i]) * 0.14, 0.45, 1.0);
      posX[i] += prevVel.vx * damping * momentumScale * hopWeight;
      posY[i] += prevVel.vy * damping * momentumScale * hopWeight;
    }
  }

  // Pin grabbed bone to cursor
  posX[startIdx] = targetX;
  posY[startIdx] = targetY;

  // Estimate body orientation for subtle anatomical rest-shape preservation
  const rot = estimateBodyRotation(bones, posX, posY, hopDist);
  const restPull = stiffness * 0.14;

  // 2. Sequential outward chain drag + distance/angular constraint passes
  const iterations = 9;
  const lagFactor = clamp(inertia * 0.48, 0, 0.52);

  for (let it = 0; it < iterations; it++) {
    posX[startIdx] = targetX;
    posY[startIdx] = targetY;

    // Gentle rest-pose angle guidance along each bone segment so limbs keep believable curves
    if (it === 0 && restPull > 0.005) {
      for (const edge of edges) {
        if (hopDist[edge.aIdx] >= 999 || hopDist[edge.bIdx] >= 999) continue;
        const aId = bones[edge.aIdx].id;
        const bId = bones[edge.bIdx].id;
        const rotX = edge.restVecX * rot.cos - edge.restVecY * rot.sin;
        const rotY = edge.restVecX * rot.sin + edge.restVecY * rot.cos;
        const desiredBX = posX[edge.aIdx] + rotX;
        const desiredBY = posY[edge.aIdx] + rotY;
        const hopB = hopDist[edge.bIdx];
        const hopA = hopDist[edge.aIdx];
        if (edge.bIdx !== startIdx && !pinnedIds.has(bId) && hopB >= hopA) {
          posX[edge.bIdx] += (desiredBX - posX[edge.bIdx]) * restPull;
          posY[edge.bIdx] += (desiredBY - posY[edge.bIdx]) * restPull;
        } else if (edge.aIdx !== startIdx && !pinnedIds.has(aId) && hopA > hopB) {
          const desiredAX = posX[edge.bIdx] - rotX;
          const desiredAY = posY[edge.bIdx] - rotY;
          posX[edge.aIdx] += (desiredAX - posX[edge.aIdx]) * restPull;
          posY[edge.aIdx] += (desiredAY - posY[edge.aIdx]) * restPull;
        }
      }
    }

    // BFS outward relaxation: driver pulls follower along chain
    for (const link of bfsParentEdge) {
      const u = link.driver;
      const v = link.follower;
      const dx = posX[v] - posX[u];
      const dy = posY[v] - posY[u];
      const d = Math.hypot(dx, dy) || 0.0001;
      const diff = d - link.restLen;

      // Trailing inertia gives a slight elastic lag on early iterations when moving fast
      const hop = hopDist[v];
      const followGain =
        it < 3 && dragSpeed > 1.5
          ? clamp(1 - lagFactor * clamp(hop * 0.25, 0.15, 0.85), 0.35, 1)
          : 1;

      const uLocked = u === startIdx || pinnedIds.has(bones[u].id);
      const vLocked = v === startIdx || pinnedIds.has(bones[v].id);
      if (uLocked && vLocked) continue;

      const corrX = (dx / d) * diff * followGain;
      const corrY = (dy / d) * diff * followGain;

      if (uLocked) {
        posX[v] -= corrX;
        posY[v] -= corrY;
      } else if (vLocked) {
        posX[u] += corrX;
        posY[u] += corrY;
      } else {
        // Weighted toward pulling follower down the chain (82% follower, 18% driver)
        posX[v] -= corrX * 0.82;
        posY[v] -= corrY * 0.82;
        posX[u] += corrX * 0.18;
        posY[u] += corrY * 0.18;
      }
    }

    // Also pull pinned bones back to their rest/current pin target lightly unless stretched beyond torso reach
    if (pinnedIds.size > 0) {
      for (let i = 0; i < n; i++) {
        if (hopDist[i] < 999 && pinnedIds.has(bones[i].id)) {
          posX[i] = oldX[i];
          posY[i] = oldY[i];
        }
      }
    }
  }

  // Record per-bone velocities so trailing inertia continues smoothly on hold & release
  const outBones: BoneNode[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const b = bones[i];
    if (hopDist[i] >= 999) {
      outBones[i] = b;
      continue;
    }
    const vx = clamp(posX[i] - oldX[i], -60, 60);
    const vy = clamp(posY[i] - oldY[i], -60, 60);
    memory.velById[b.id] = { vx, vy };
    outBones[i] = { ...b, x: posX[i], y: posY[i] };
  }

  return outBones;
}

/**
 * Advances one physics settle tick after pointer pause or release so trailing chain bones
 * finish swinging with inertia and return to exact segment lengths smoothly.
 */
export function stepBoneInertiaSettle(
  bones: BoneNode[],
  heldBoneId: string | null,
  config: ChainInertiaConfig,
  memory: BonePhysicsMemory
): { bones: BoneNode[]; settled: boolean } {
  if (bones.length < 2) {
    return { bones, settled: true };
  }

  memory.settleTicks += 1;
  if (memory.settleTicks > 42) {
    // Hard-stop safety cap so animation loop always terminates cleanly
    memory.velById = {};
    return { bones, settled: true };
  }

  const rootTargetId = heldBoneId || memory.lastTargetId || bones[0].id;
  const { n, startIdx, hopDist, bfsParentEdge, edges } = buildSkeletonTopology(bones, rootTargetId);
  const pinnedIds = resolveAnchorBoneIds(bones, config.anchorMode, heldBoneId || '');

  const posX = new Float64Array(n);
  const posY = new Float64Array(n);
  const oldX = new Float64Array(n);
  const oldY = new Float64Array(n);

  for (let i = 0; i < n; i++) {
    posX[i] = bones[i].x;
    posY[i] = bones[i].y;
    oldX[i] = bones[i].x;
    oldY[i] = bones[i].y;
  }

  const damping = clamp(0.74 + config.inertia * 0.14, 0.7, 0.9);
  const rot = estimateBodyRotation(bones, posX, posY, hopDist);
  const restSpring = clamp(config.stiffness * 0.08, 0.01, 0.12);

  let maxVel = 0;
  for (let i = 0; i < n; i++) {
    if (hopDist[i] >= 999) continue;
    const b = bones[i];
    if (heldBoneId && b.id === heldBoneId) continue;
    if (pinnedIds.has(b.id)) continue;
    const v = memory.velById[b.id];
    if (v) {
      const nvx = v.vx * damping;
      const nvy = v.vy * damping;
      posX[i] += nvx;
      posY[i] += nvy;
      maxVel = Math.max(maxVel, Math.hypot(nvx, nvy));
    }
  }

  // Enforce rest-pose spring gently & strict segment constraints
  for (let it = 0; it < 10; it++) {
    if (heldBoneId) {
      posX[startIdx] = oldX[startIdx];
      posY[startIdx] = oldY[startIdx];
    }

    if (it === 0) {
      for (const edge of edges) {
        if (hopDist[edge.aIdx] >= 999 || hopDist[edge.bIdx] >= 999) continue;
        const rotX = edge.restVecX * rot.cos - edge.restVecY * rot.sin;
        const rotY = edge.restVecX * rot.sin + edge.restVecY * rot.cos;
        if (edge.bIdx !== startIdx || !heldBoneId) {
          if (!pinnedIds.has(bones[edge.bIdx].id)) {
            posX[edge.bIdx] += (posX[edge.aIdx] + rotX - posX[edge.bIdx]) * restSpring;
            posY[edge.bIdx] += (posY[edge.aIdx] + rotY - posY[edge.bIdx]) * restSpring;
          }
        }
      }
    }

    for (const link of bfsParentEdge) {
      const u = link.driver;
      const v = link.follower;
      const dx = posX[v] - posX[u];
      const dy = posY[v] - posY[u];
      const d = Math.hypot(dx, dy) || 0.0001;
      const diff = d - link.restLen;
      const uLocked = (heldBoneId !== null && u === startIdx) || pinnedIds.has(bones[u].id);
      const vLocked = (heldBoneId !== null && v === startIdx) || pinnedIds.has(bones[v].id);
      if (uLocked && vLocked) continue;
      const corrX = (dx / d) * diff;
      const corrY = (dy / d) * diff;
      if (uLocked) {
        posX[v] -= corrX;
        posY[v] -= corrY;
      } else if (vLocked) {
        posX[u] += corrX;
        posY[u] += corrY;
      } else {
        posX[v] -= corrX * 0.72;
        posY[v] -= corrY * 0.72;
        posX[u] += corrX * 0.28;
        posY[u] += corrY * 0.28;
      }
    }
  }

  let maxMove = 0;
  const nextBones: BoneNode[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const b = bones[i];
    if (hopDist[i] >= 999) {
      nextBones[i] = b;
      continue;
    }
    const vx = clamp(posX[i] - oldX[i], -45, 45);
    const vy = clamp(posY[i] - oldY[i], -45, 45);
    maxMove = Math.max(maxMove, Math.hypot(vx, vy));
    memory.velById[b.id] = { vx, vy };
    nextBones[i] = { ...b, x: posX[i], y: posY[i] };
  }

  const settled = maxMove < 0.22 && maxVel < 0.25 && memory.settleTicks > 2;
  if (settled) {
    memory.velById = {};
  }
  return { bones: nextBones, settled };
}

/**
 * Generates N smooth sequential animation bone poses from dragging targetBoneId by (dx, dy)
 * with realistic inertial lag, follow-through, and elastic settle.
 */
export function generateChainInertiaKeyframes(
  baseBones: BoneNode[],
  targetBoneId: string,
  deltaX: number,
  deltaY: number,
  frameCount: number,
  config: ChainInertiaConfig
): BoneNode[][] {
  if (baseBones.length === 0 || frameCount < 2) return [baseBones.map((b) => ({ ...b }))];
  const target = baseBones.find((b) => b.id === targetBoneId) || baseBones[0];
  const startX = target.x;
  const startY = target.y;
  const mem = createBonePhysicsMemory();
  let working = baseBones.map((b) => ({ ...b }));
  const result: BoneNode[][] = [];

  const moveFrames = Math.max(2, Math.round(frameCount * 0.65));
  for (let f = 0; f < frameCount; f++) {
    if (f < moveFrames) {
      const t = (f + 1) / moveFrames;
      // Smooth easeOutCubic motion along drag path
      const ease = 1 - Math.pow(1 - t, 2.4);
      const tx = startX + deltaX * ease;
      const ty = startY + deltaY * ease;
      working = solveChainInertiaDrag(working, target.id, tx, ty, config, mem);
      // Sub-step once for rich arc smoothness
      working = solveChainInertiaDrag(working, target.id, tx, ty, config, mem);
    } else {
      // Follow-through & secondary inertia settle frames after arm stops!
      for (let sub = 0; sub < 3; sub++) {
        working = stepBoneInertiaSettle(working, target.id, config, mem).bones;
      }
    }
    result.push(working.map((b) => ({ ...b })));
  }

  return result;
}

// ============================================================================
// AUTO-RIG ASSEMBLER (Biped, Articulated Chain, Quadruped)
// ============================================================================

function computeLayerArtworkBounds(mesh: PuppetMeshData): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
} {
  const ctx = mesh.sourceCanvas.getContext('2d');
  if (!ctx) {
    const b = mesh.bounds;
    return {
      minX: b.x,
      minY: b.y,
      maxX: b.x + b.width,
      maxY: b.y + b.height,
      width: b.width,
      height: b.height,
      cx: b.x + b.width * 0.5,
      cy: b.y + b.height * 0.5,
    };
  }
  const w = mesh.sourceCanvas.width;
  const h = mesh.sourceCanvas.height;
  const rgba = ctx.getImageData(0, 0, w, h).data;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  const x0 = Math.max(0, Math.floor(mesh.bounds.x));
  const y0 = Math.max(0, Math.floor(mesh.bounds.y));
  const x1 = Math.min(w - 1, Math.ceil(mesh.bounds.x + mesh.bounds.width));
  const y1 = Math.min(h - 1, Math.ceil(mesh.bounds.y + mesh.bounds.height));
  for (let y = y0; y <= y1; y++) {
    const row = y * w;
    for (let x = x0; x <= x1; x++) {
      if (rgba[(row + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX <= minX || maxY <= minY) {
    const b = mesh.bounds;
    minX = b.x;
    minY = b.y;
    maxX = b.x + b.width;
    maxY = b.y + b.height;
  }
  const width = Math.max(20, maxX - minX);
  const height = Math.max(20, maxY - minY);
  return {
    minX,
    minY,
    maxX,
    maxY,
    width,
    height,
    cx: minX + width * 0.5,
    cy: minY + height * 0.5,
  };
}

function buildChainAlongArtwork(mesh: PuppetMeshData, linkCount: number): BoneNode[] {
  const count = clamp(Math.round(linkCount), 3, 12);
  const b = computeLayerArtworkBounds(mesh);
  const ctx = mesh.sourceCanvas.getContext('2d');
  const w = mesh.sourceCanvas.width;
  const h = mesh.sourceCanvas.height;
  const rgba = ctx ? ctx.getImageData(0, 0, w, h).data : null;

  const horizontal = b.width > b.height * 1.15;
  const pts: Point[] = [];

  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    if (horizontal) {
      const x = b.minX + t * b.width;
      let sumY = 0;
      let cnt = 0;
      if (rgba) {
        const ix = clamp(Math.round(x), 0, w - 1);
        for (let y = Math.max(0, Math.floor(b.minY)); y <= Math.min(h - 1, Math.ceil(b.maxY)); y++) {
          if (rgba[(y * w + ix) * 4 + 3] > 20) {
            sumY += y;
            cnt++;
          }
        }
      }
      pts.push({ x, y: cnt > 0 ? sumY / cnt : b.cy });
    } else {
      const y = b.minY + t * b.height;
      let sumX = 0;
      let cnt = 0;
      if (rgba) {
        const iy = clamp(Math.round(y), 0, h - 1);
        for (let x = Math.max(0, Math.floor(b.minX)); x <= Math.min(w - 1, Math.ceil(b.maxX)); x++) {
          if (rgba[(iy * w + x) * 4 + 3] > 20) {
            sumX += x;
            cnt++;
          }
        }
      }
      pts.push({ x: cnt > 0 ? sumX / cnt : b.cx, y });
    }
  }

  return pts.map((pt, i) => ({
    id: i === 0 ? 'chain-root' : `chain-${i}`,
    parentId: i === 0 ? null : i === 1 ? 'chain-root' : `chain-${i - 1}`,
    restX: pt.x,
    restY: pt.y,
    x: pt.x,
    y: pt.y,
    layerId: mesh.layerId,
    label: i === 0 ? 'Raíz Cadena' : i === count - 1 ? 'Punta / Extremo' : `Eslabón ${i + 1}`,
  }));
}

function buildQuadrupedSkeleton(mesh: PuppetMeshData): BoneNode[] {
  const b = computeLayerArtworkBounds(mesh);
  const lid = mesh.layerId;
  const mk = (id: string, parentId: string | null, rx: number, ry: number, label: string): BoneNode => {
    const x = b.minX + b.width * rx;
    const y = b.minY + b.height * ry;
    return { id, parentId, restX: x, restY: y, x, y, layerId: lid, label };
  };

  return [
    mk('hip', null, 0.34, 0.45, 'Cadera'),
    mk('chest', 'hip', 0.64, 0.42, 'Pecho / Lomo'),
    mk('neck', 'chest', 0.78, 0.28, 'Cuello'),
    mk('head', 'neck', 0.89, 0.2, 'Cabeza'),
    mk('tail1', 'hip', 0.18, 0.4, 'Cola 1'),
    mk('tailTip', 'tail1', 0.06, 0.34, 'Punta Cola'),
    mk('fLegKnee', 'chest', 0.66, 0.68, 'Pata Del. Rodilla'),
    mk('fLegFoot', 'fLegKnee', 0.68, 0.94, 'Pata Del. Pie'),
    mk('bLegKnee', 'hip', 0.32, 0.68, 'Pata Tras. Rodilla'),
    mk('bLegFoot', 'bLegKnee', 0.3, 0.94, 'Pata Tras. Pie'),
  ];
}

export interface AutoRigAssemblyResult {
  bones: BoneNode[];
  meshes: PuppetMeshData[];
  layerIds: string[];
  resolvedStyle: Exclude<AutoRigStyle, 'auto'>;
  summary: string;
}

/**
 * Automatically inspects artwork across target/visible layers and assembles a labeled,
 * chain-ready skeleton with PuppetMeshData captures.
 */
export function assembleAutoRigForLayer(
  project: Project,
  frameIndex: number,
  preferredLayerId: string,
  style: AutoRigStyle = 'auto',
  options?: { chainLinks?: number; anchorAllVisibleLayers?: boolean }
): AutoRigAssemblyResult | null {
  const visibleLayers = project.layers.filter((l) => l.visible);
  const frame = project.frames[frameIndex];
  if (!frame) return null;

  let meshes: PuppetMeshData[] = [];
  if (options?.anchorAllVisibleLayers) {
    meshes = captureMultiLayerPuppetMeshes(
      project,
      frameIndex,
      visibleLayers.map((l) => l.id)
    );
  }
  if (meshes.length === 0) {
    const primary = captureLayerPuppetMesh(project, frameIndex, preferredLayerId);
    if (primary) meshes = [primary];
  }
  if (meshes.length === 0) return null;

  const primaryMesh = meshes[0];
  const bounds = computeLayerArtworkBounds(primaryMesh);

  // Pick best style if 'auto'
  let resolvedStyle: Exclude<AutoRigStyle, 'auto'> =
    style === 'auto' ? 'biped' : style;
  const detectedBody = detectDrawnBody(project, frameIndex, primaryMesh.layerId);

  if (style === 'auto') {
    if (bounds.width > bounds.height * 1.45) {
      resolvedStyle = 'quadruped';
    } else if (detectedBody && detectedBody.confidence >= 45) {
      resolvedStyle = 'biped';
    } else if (bounds.height > bounds.width * 2.4) {
      resolvedStyle = 'chain';
    } else {
      resolvedStyle = 'biped';
    }
  }

  let bones: BoneNode[] = [];
  let summary = '';

  if (resolvedStyle === 'chain') {
    const links = options?.chainLinks ?? 6;
    bones = buildChainAlongArtwork(primaryMesh, links);
    summary = `Cadena articulada de ${bones.length} huesos ensamblada`;
  } else if (resolvedStyle === 'quadruped') {
    bones = buildQuadrupedSkeleton(primaryMesh);
    summary = `Esqueleto cuadrúpedo (${bones.length} juntas) ensamblado`;
  } else {
    if (detectedBody) {
      bones = detectedBody.restBones.map((b) => ({
        ...b,
        layerId: primaryMesh.layerId,
        label: BODY_JOINT_LABELS[b.id] || b.id,
      }));
      summary = `Esqueleto bípedo (${bones.length} juntas) ensamblado en personaje`;
    } else {
      // Clean proportional fallback inside artwork bbox
      const mk = (id: string, parentId: string | null, rx: number, ry: number): BoneNode => {
        const x = bounds.minX + bounds.width * rx;
        const y = bounds.minY + bounds.height * ry;
        return {
          id,
          parentId,
          restX: x,
          restY: y,
          x,
          y,
          layerId: primaryMesh.layerId,
          label: BODY_JOINT_LABELS[id] || id,
        };
      };
      bones = [
        mk('hip', null, 0.5, 0.54),
        mk('chest', 'hip', 0.5, 0.34),
        mk('head', 'chest', 0.5, 0.14),
        mk('lShoulder', 'chest', 0.37, 0.32),
        mk('lElbow', 'lShoulder', 0.24, 0.44),
        mk('lHand', 'lElbow', 0.14, 0.56),
        mk('rShoulder', 'chest', 0.63, 0.32),
        mk('rElbow', 'rShoulder', 0.76, 0.44),
        mk('rHand', 'rElbow', 0.86, 0.56),
        mk('lKnee', 'hip', 0.4, 0.74),
        mk('lFoot', 'lKnee', 0.38, 0.94),
        mk('rKnee', 'hip', 0.6, 0.74),
        mk('rFoot', 'rKnee', 0.62, 0.94),
      ];
      summary = `Esqueleto bípedo adaptable (${bones.length} juntas) ensamblado`;
    }
  }

  return {
    bones,
    meshes,
    layerIds: meshes.map((m) => m.layerId),
    resolvedStyle,
    summary,
  };
}

// ============================================================================
// AUTOMATIC NATURAL-LANGUAGE RIG & BONES INTERPRETER
// ============================================================================

export interface InterpretedRigPlan {
  understood: boolean;
  title: string;
  detail: string;
  confidence: number;
  actions: {
    assembleStyle?: AutoRigStyle;
    chainLinkCount?: number;
    anchorAllVisibleLayers?: boolean;
    enableChainDrag?: boolean;
    inertiaStrength?: number;
    stiffness?: number;
    anchorPinMode?: AnchorPinMode;
    dragBoneQuery?: string;
    dragDelta?: { dx: number; dy: number };
    generateFramesCount?: number;
    bodyPreset?: BodyPresetId;
    resetPose?: boolean;
    clearRig?: boolean;
  };
}

export function resolveTargetBoneByQuery(bones: BoneNode[], rawQuery: string): BoneNode | null {
  if (bones.length === 0) return null;
  const q = normalizeText(rawQuery);
  const wantLeft = /\b(izq|izquierdo|izquierda|left)\b/.test(q);
  const wantRight = /\b(der|derecho|derecha|right)\b/.test(q);

  // Explicit joint checks
  const candidates: { match: RegExp; ids: string[]; labelHint: string }[] = [
    {
      match: /\b(mano|brazo|muneca|arm|hand)\b/,
      ids: wantLeft ? ['lHand', 'lElbow'] : wantRight ? ['rHand', 'rElbow'] : ['rHand', 'lHand'],
      labelHint: 'mano',
    },
    {
      match: /\b(codo|antebrazo|elbow)\b/,
      ids: wantLeft ? ['lElbow'] : wantRight ? ['rElbow'] : ['rElbow', 'lElbow'],
      labelHint: 'codo',
    },
    {
      match: /\b(hombro|shoulder)\b/,
      ids: wantLeft ? ['lShoulder'] : wantRight ? ['rShoulder'] : ['rShoulder', 'lShoulder'],
      labelHint: 'hombro',
    },
    {
      match: /\b(cabeza|head|cuello)\b/,
      ids: ['head', 'neck'],
      labelHint: 'cabeza',
    },
    {
      match: /\b(pecho|torso|espalda|chest)\b/,
      ids: ['chest'],
      labelHint: 'pecho',
    },
    {
      match: /\b(cadera|hip|cintura|raiz|root)\b/,
      ids: ['hip', 'chain-root'],
      labelHint: 'cadera',
    },
    {
      match: /\b(rodilla|pierna|muslo|knee|leg)\b/,
      ids: wantLeft ? ['lKnee', 'bLegKnee'] : wantRight ? ['rKnee', 'fLegKnee'] : ['rKnee', 'lKnee'],
      labelHint: 'rodilla',
    },
    {
      match: /\b(pie|pies|zapato|pata|foot|feet)\b/,
      ids: wantLeft ? ['lFoot', 'bLegFoot'] : wantRight ? ['rFoot', 'fLegFoot'] : ['rFoot', 'lFoot'],
      labelHint: 'pie',
    },
    {
      match: /\b(cola|punta|extremo|capa|pelo|tail|tip)\b/,
      ids: ['tailTip', 'tail1'],
      labelHint: 'punta',
    },
  ];

  for (const c of candidates) {
    if (!c.match.test(q)) continue;
    for (const id of c.ids) {
      const exact = bones.find((b) => b.id === id);
      if (exact) return exact;
    }
    const byLbl = bones.find((b) => normalizeText(b.label || '').includes(c.labelHint));
    if (byLbl) return byLbl;
  }

  // Fallback by geometric extremity for manually placed bones!
  if (/\b(brazo|mano|punta|extremo|cola)\b/.test(q)) {
    const sorted = [...bones].sort((a, b) => (wantLeft ? a.x - b.x : b.x - a.x));
    return sorted[0];
  }
  if (/\b(cabeza|arriba|top)\b/.test(q)) {
    return [...bones].sort((a, b) => a.y - b.y)[0];
  }
  if (/\b(pie|abajo|pata)\b/.test(q)) {
    return [...bones].sort((a, b) => b.y - a.y)[0];
  }
  return bones[bones.length - 1];
}

export function interpretRigCommand(
  prompt: string,
  currentBones: BoneNode[]
): InterpretedRigPlan {
  const q = normalizeText(prompt);
  if (!q) {
    return {
      understood: false,
      title: 'Escribe una instrucción para Rig y Bones',
      detail: 'Ej: "Ensambla huesos y arrastra por el brazo derecho con inercia"',
      confidence: 0,
      actions: {},
    };
  }

  const actions: InterpretedRigPlan['actions'] = {};
  const parts: string[] = [];

  // 1. Reset / Clear checks
  if (/\b(limpia|borra|elimina|quita)\b.*\b(huesos|rig|esqueleto)\b/.test(q)) {
    return {
      understood: true,
      title: 'Limpiar esqueleto del fotograma',
      detail: 'Elimina los huesos actuales del fotograma.',
      confidence: 96,
      actions: { clearRig: true },
    };
  }
  if (/\b(restaura|reinicia|reset)\b/.test(q)) {
    return {
      understood: true,
      title: 'Restaurar pose base',
      detail: 'Devuelve todos los huesos a su posición de reposo.',
      confidence: 95,
      actions: { resetPose: true },
    };
  }

  // 2. Anchor layers
  if (/\b(ancla|une|agrupa|combina)\b.*\b(capa|capas|todo|personaje)\b/.test(q)) {
    actions.anchorAllVisibleLayers = true;
    parts.push('Anclar capas visibles');
  }

  // 3. Auto-assemble / Detect rig style
  const wantsAssemble = /\b(ensambla|arma|crea|pon|coloca|detecta|genera rig|rig|esqueleto)\b/.test(q);
  const linkMatch = q.match(/\b(\d{1,2})\s*(huesos|eslabones|nodos|juntas)\b/);
  if (linkMatch) {
    actions.chainLinkCount = clamp(parseInt(linkMatch[1], 10), 3, 12);
  }

  if (/\b(cadena|cola|pelo|cabello|capa|tentaculo|cuerda|latigo|brazo suelto)\b/.test(q) && wantsAssemble) {
    actions.assembleStyle = 'chain';
    parts.push(`Cadena de ${actions.chainLinkCount || 6} huesos`);
  } else if (/\b(cuadrupedo|perro|gato|animal|bestia|caballo)\b/.test(q)) {
    actions.assembleStyle = 'quadruped';
    parts.push('Rig Cuadrúpedo');
  } else if (wantsAssemble || currentBones.length === 0) {
    if (/\b(personaje|cuerpo|bipedo|humano|ensambla|esqueleto|detecta|pon huesos)\b/.test(q)) {
      actions.assembleStyle = 'biped';
      parts.push('Rig Bípedo completo');
    }
  }

  // 4. Chain + Inertia Physics Configuration
  if (/\b(cadena|inercia|arrastre|rebote|elastico|fluido|seguimiento|fisica)\b/.test(q)) {
    actions.enableChainDrag = !/\b(desactiva|apaga|sin cadena|sin inercia|off)\b/.test(q);
    if (actions.enableChainDrag) {
      if (/\b(alta|fuerte|maxima|mucha|suelta|extrema)\b/.test(q)) {
        actions.inertiaStrength = 0.92;
        actions.stiffness = 0.22;
        parts.push('Inercia Alta (92%)');
      } else if (/\b(baja|suave|poca|rigida)\b/.test(q)) {
        actions.inertiaStrength = 0.45;
        actions.stiffness = 0.62;
        parts.push('Inercia Suave (45%)');
      } else {
        actions.inertiaStrength = 0.78;
        parts.push('Cadena + Inercia (78%)');
      }
    } else {
      parts.push('Cadena desactivada');
    }
  }

  if (/\b(pies fijos|ancla pies|suelo fijo|pies anclados)\b/.test(q)) {
    actions.anchorPinMode = 'feet';
    actions.enableChainDrag = true;
    parts.push('Anclaje: Pies Fijos');
  } else if (/\b(cadera fija|cadera anclada|centro fijo)\b/.test(q)) {
    actions.anchorPinMode = 'hip';
    actions.enableChainDrag = true;
    parts.push('Anclaje: Cadera Fija');
  } else if (/\b(arrastre libre|cuerpo libre|sin ancla|libre)\b/.test(q)) {
    actions.anchorPinMode = 'free';
    actions.enableChainDrag = true;
    parts.push('Arrastre Libre en Cadena');
  }

  // 5. Drag Target & Direction Intent
  const hasDragVerb = /\b(arrastra|jala|tira|mueve|estira|levanta|baja|empuja|saca)\b/.test(q);
  const partMatch = q.match(
    /\b(brazo derecho|brazo izquierdo|mano derecha|mano izquierda|brazo|mano|codo|cabeza|cuello|torso|pecho|cadera|pierna|rodilla|pie|cola|punta|extremo)\b/
  );
  if (hasDragVerb || partMatch) {
    actions.enableChainDrag = actions.enableChainDrag ?? true;
    actions.inertiaStrength = actions.inertiaStrength ?? 0.82;
    const boneQuery = partMatch ? partMatch[0] : 'brazo derecho';
    actions.dragBoneQuery = boneQuery;

    const mag = /\b(mucho|fuerte|largo|lejos|todo)\b/.test(q)
      ? 150
      : /\b(poco|suave|ligero)\b/.test(q)
      ? 55
      : 105;
    let dx = 0;
    let dy = 0;
    if (/\b(arriba|sube|levanta|alto|cielo)\b/.test(q)) dy -= mag;
    if (/\b(abajo|baja|cae|suelo)\b/.test(q)) dy += mag;
    if (/\b(derecha|adelante)\b/.test(q)) dx += mag;
    if (/\b(izquierda|atras)\b/.test(q)) dx -= mag;

    // Default intuitive vector if user says "arrastra por el brazo" without explicit direction
    if (dx === 0 && dy === 0) {
      if (/\b(izq|left)\b/.test(q)) {
        dx = -mag * 0.9;
        dy = -mag * 0.45;
      } else {
        dx = mag * 0.9;
        dy = -mag * 0.45;
      }
    }
    actions.dragDelta = { dx: Math.round(dx), dy: Math.round(dy) };
    parts.push(`Arrastre por ${boneQuery}`);
  }

  // 6. Multi-frame inertia animation synthesis OR body animation presets
  const framesMatch = q.match(/\b(\d{1,2})\s*(fotogramas|frames|cuadros)\b/);
  if (framesMatch) {
    actions.generateFramesCount = clamp(parseInt(framesMatch[1], 10), 2, 16);
    parts.push(`Generar ${actions.generateFramesCount} fotogramas`);
  } else if (/\b(anima|secuencia|simulacion|simula|seguimiento|rebote)\b/.test(q)) {
    actions.generateFramesCount = 6;
    parts.push('Generar 6 fotogramas con inercia');
  }

  const presetMap: { re: RegExp; preset: BodyPresetId; label: string }[] = [
    { re: /\b(corre|correr|run)\b/, preset: 'run', label: 'Ciclo Correr' },
    { re: /\b(camina|caminar|anda|walk)\b/, preset: 'walk', label: 'Ciclo Caminar' },
    { re: /\b(saluda|saludar|wave)\b/, preset: 'wave', label: 'Saludo' },
    { re: /\b(salta|saltar|brinca|jump)\b/, preset: 'jump', label: 'Salto' },
    { re: /\b(golpea|puño|pega|punch)\b/, preset: 'punch', label: 'Golpe' },
    { re: /\b(patea|patada|kick)\b/, preset: 'kick', label: 'Patada' },
    { re: /\b(agacha|agacharse|crouch)\b/, preset: 'crouch', label: 'Agacharse' },
    { re: /\b(baila|bailar|dance)\b/, preset: 'dance', label: 'Baile' },
  ];
  for (const pm of presetMap) {
    if (pm.re.test(q)) {
      actions.bodyPreset = pm.preset;
      actions.assembleStyle = actions.assembleStyle || (currentBones.length < 13 ? 'biped' : undefined);
      parts.push(pm.label);
      break;
    }
  }

  const understood = Object.keys(actions).length > 0;
  return {
    understood,
    title: understood ? parts.join(' · ') : 'Instrucción no reconocida claramente',
    detail: understood
      ? 'Listo para ejecutar automáticamente sobre el esqueleto y capa actuales.'
      : 'Prueba: "Ensambla huesos al personaje y arrastra por el brazo derecho con inercia"',
    confidence: understood ? Math.min(98, 72 + parts.length * 8) : 15,
    actions,
  };
}

/**
 * Synthesizes cyclic pose keyframes when the interpreter triggers a body action preset.
 */
export function generateBodyActionFramesForRig(
  restBones: BoneNode[],
  preset: BodyPresetId,
  frameCount: number
): BoneNode[][] {
  if (restBones.length < 13) return [restBones.map((b) => ({ ...b }))];
  let minY = Infinity;
  let maxY = -Infinity;
  for (const b of restBones) {
    if (b.restY < minY) minY = b.restY;
    if (b.restY > maxY) maxY = b.restY;
  }
  const bodyH = Math.max(80, (maxY - minY) * 1.18);
  const out: BoneNode[][] = [];
  for (let i = 0; i < frameCount; i++) {
    const phase = i / Math.max(1, frameCount);
    const posed = evaluateBodyPresetPose(restBones, bodyH, preset, phase, 1, 1);
    const labelMap = new Map(restBones.map((b) => [b.id, { layerId: b.layerId, label: b.label }]));
    out.push(
      posed.map((b) => ({
        ...b,
        layerId: labelMap.get(b.id)?.layerId ?? b.layerId,
        label: labelMap.get(b.id)?.label ?? b.label,
      }))
    );
  }
  return out;
}
