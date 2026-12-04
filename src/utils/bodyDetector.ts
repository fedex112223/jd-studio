import { BodyPresetId, BoneNode, Point, Project } from '../types/animation';
import { captureLayerPuppetMesh, PuppetMeshData } from './bonePuppet';

export interface BodyJointMeta {
  id: string;
  label: string;
}

export interface DetectedBodyRig {
  detected: boolean;
  bodyKind: 'stickman' | 'character' | 'silhouette';
  confidence: number;
  summary: string;
  bodyHeight: number;
  bodyWidth: number;
  mesh: PuppetMeshData;
  restBones: BoneNode[];
}

export interface BodyPresetInfo {
  id: BodyPresetId;
  label: string;
  defaultFrames: number;
}

export const BODY_MOTION_PRESETS: BodyPresetInfo[] = [
  { id: 'run', label: 'Correr', defaultFrames: 8 },
  { id: 'walk', label: 'Caminar', defaultFrames: 8 },
  { id: 'punch', label: 'Golpear', defaultFrames: 7 },
  { id: 'crouch', label: 'Agacharse', defaultFrames: 7 },
  { id: 'wave', label: 'Saludar', defaultFrames: 8 },
  { id: 'jump', label: 'Saltar', defaultFrames: 8 },
  { id: 'kick', label: 'Patear', defaultFrames: 7 },
  { id: 'dance', label: 'Bailar', defaultFrames: 8 },
];

export const BODY_JOINT_LABELS: Record<string, string> = {
  hip: 'Cadera',
  chest: 'Pecho',
  head: 'Cabeza',
  lShoulder: 'Hombro Izq',
  lElbow: 'Codo Izq',
  lHand: 'Mano Izq',
  rShoulder: 'Hombro Der',
  rElbow: 'Codo Der',
  rHand: 'Mano Der',
  lKnee: 'Rodilla Izq',
  lFoot: 'Pie Izq',
  rKnee: 'Rodilla Der',
  rFoot: 'Pie Der',
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function makeBone(id: string, parentId: string | null, x: number, y: number): BoneNode {
  return { id, parentId, restX: x, restY: y, x, y };
}

/**
 * Analyzes the alpha silhouette on the active layer (or first visible non-empty layer)
 * to detect a drawn human body or stickman and fit an articulated 13-joint skeleton rig.
 */
export function detectDrawnBody(
  project: Project,
  frameIndex: number,
  preferredLayerId: string
): DetectedBodyRig | null {
  const mesh = captureLayerPuppetMesh(project, frameIndex, preferredLayerId);
  if (!mesh) return null;

  const w = project.width;
  const h = project.height;
  const ctx = mesh.sourceCanvas.getContext('2d');
  if (!ctx) return null;
  const rgba = ctx.getImageData(0, 0, w, h).data;

  // Tight ink bounds (without puppet padding)
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  let inkPixels = 0;

  const bx0 = Math.max(0, Math.floor(mesh.bounds.x));
  const by0 = Math.max(0, Math.floor(mesh.bounds.y));
  const bx1 = Math.min(w - 1, Math.ceil(mesh.bounds.x + mesh.bounds.width));
  const by1 = Math.min(h - 1, Math.ceil(mesh.bounds.y + mesh.bounds.height));

  for (let y = by0; y <= by1; y++) {
    const row = y * w;
    for (let x = bx0; x <= bx1; x++) {
      if (rgba[(row + x) * 4 + 3] > 20) {
        inkPixels++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY || inkPixels < 24) return null;

  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const inkDensity = inkPixels / Math.max(1, bw * bh);

  // Build row stats
  const rowMass = new Float32Array(bh);
  const rowMinX = new Int32Array(bh).fill(-1);
  const rowMaxX = new Int32Array(bh).fill(-1);
  const rowSumX = new Float32Array(bh);
  const rowClusters = new Uint8Array(bh);

  for (let ry = 0; ry < bh; ry++) {
    const y = minY + ry;
    const row = y * w;
    let inRun = false;
    let gap = 0;
    let clusters = 0;
    let mass = 0;
    let sx = 0;

    for (let x = minX; x <= maxX; x++) {
      const solid = rgba[(row + x) * 4 + 3] > 20;
      if (solid) {
        if (rowMinX[ry] === -1) rowMinX[ry] = x;
        rowMaxX[ry] = x;
        mass++;
        sx += x;
        if (!inRun) {
          clusters++;
          inRun = true;
        }
        gap = 0;
      } else if (inRun) {
        gap++;
        if (gap >= Math.max(3, Math.round(bw * 0.04))) {
          inRun = false;
        }
      }
    }
    rowMass[ry] = mass;
    rowSumX[ry] = sx;
    rowClusters[ry] = clusters;
  }

  // 1. Head region (top 0%..26%)
  const headEndRy = Math.max(4, Math.round(bh * 0.25));
  let headSumX = 0;
  let headSumY = 0;
  let headCount = 0;
  for (let ry = 0; ry < headEndRy; ry++) {
    if (rowMass[ry] > 0) {
      headSumX += rowSumX[ry];
      headSumY += (minY + ry) * rowMass[ry];
      headCount += rowMass[ry];
    }
  }
  const headX = headCount > 0 ? headSumX / headCount : minX + bw * 0.5;
  const headY = headCount > 0 ? headSumY / headCount : minY + bh * 0.13;

  // Locate neck constriction around 16%..32%
  let neckRy = Math.round(bh * 0.24);
  let bestNeckScore = Infinity;
  for (let ry = Math.round(bh * 0.15); ry <= Math.round(bh * 0.32); ry++) {
    if (ry < 0 || ry >= bh || rowMass[ry] === 0) continue;
    const span = rowMaxX[ry] - rowMinX[ry] + 1;
    const score = span + rowMass[ry] * 0.6;
    if (score < bestNeckScore) {
      bestNeckScore = score;
      neckRy = ry;
    }
  }
  const neckY = minY + neckRy;

  // 2. Central torso axis (26%..58%) within central corridor around headX
  const corridor = Math.max(12, bw * 0.28);
  let torsoSumX = 0;
  let torsoCount = 0;
  for (let ry = Math.round(bh * 0.26); ry <= Math.round(bh * 0.56); ry++) {
    const y = minY + ry;
    const row = y * w;
    for (let x = minX; x <= maxX; x++) {
      if (Math.abs(x - headX) <= corridor && rgba[(row + x) * 4 + 3] > 20) {
        torsoSumX += x;
        torsoCount++;
      }
    }
  }
  const torsoX = torsoCount > 0 ? torsoSumX / torsoCount : headX;

  // 3. Hip / leg-split detection (44%..72%)
  let hipRy = Math.round(bh * 0.54);
  let foundSplit = false;
  for (let ry = Math.round(bh * 0.44); ry <= Math.round(bh * 0.72); ry++) {
    if (ry >= bh) break;
    // Check if there is an empty central gap separating left and right legs
    const cx = Math.round(torsoX);
    let hasLeft = false;
    let hasRight = false;
    let centerEmpty = true;
    const y = minY + ry;
    const row = y * w;
    for (let x = minX; x <= maxX; x++) {
      if (rgba[(row + x) * 4 + 3] > 20) {
        if (x < cx - Math.max(2, bw * 0.03)) hasLeft = true;
        if (x > cx + Math.max(2, bw * 0.03)) hasRight = true;
        if (Math.abs(x - cx) <= Math.max(1, bw * 0.02)) centerEmpty = false;
      }
    }
    if (hasLeft && hasRight && centerEmpty) {
      hipRy = ry;
      foundSplit = true;
      break;
    }
  }
  const hipY = clamp(minY + hipRy, minY + bh * 0.42, minY + bh * 0.68);
  const hipX = torsoX;

  const shoulderY = clamp(neckY + (hipY - neckY) * 0.2, minY + bh * 0.22, hipY - 12);
  const chestY = clamp(neckY + (hipY - neckY) * 0.32, shoulderY, hipY - 8);
  const chestX = (torsoX + headX) * 0.5;

  // Shoulder width estimate from ink near shoulderY
  const shoulderHalfW = clamp(
    (() => {
      const ry = clamp(Math.round(shoulderY - minY), 0, bh - 1);
      if (rowMinX[ry] >= 0 && rowMaxX[ry] >= 0) {
        const halfSpan = (rowMaxX[ry] - rowMinX[ry]) * 0.5;
        // For T-pose stickman, halfSpan includes full arm; clamp shoulder width anatomically
        return Math.min(bh * 0.14, Math.max(bh * 0.06, halfSpan * 0.42));
      }
      return bh * 0.09;
    })(),
    6,
    bw * 0.26
  );

  const lShoulderPos: Point = { x: chestX - shoulderHalfW, y: shoulderY };
  const rShoulderPos: Point = { x: chestX + shoulderHalfW, y: shoulderY };

  // 4. Arms detection (scan 14%..64% outside central torso corridor)
  const armExcludeHalf = Math.max(shoulderHalfW * 1.18, bw * 0.12);
  const armTopY = Math.round(minY + bh * 0.12);
  const armBotY = Math.round(minY + bh * 0.65);

  const detectArmSide = (
    shoulder: Point,
    sideSign: -1 | 1
  ): { elbow: Point; hand: Point; foundArm: boolean } => {
    let bestPt: Point | null = null;
    let bestDist = 0;

    for (let y = armTopY; y <= armBotY; y++) {
      const row = y * w;
      for (let x = minX; x <= maxX; x++) {
        if (rgba[(row + x) * 4 + 3] <= 20) continue;
        const dxCenter = (x - chestX) * sideSign;
        if (dxCenter < armExcludeHalf) continue;
        const d = Math.hypot(x - shoulder.x, y - shoulder.y);
        if (d > bestDist) {
          bestDist = d;
          bestPt = { x, y };
        }
      }
    }

    if (!bestPt || bestDist < bh * 0.12) {
      // Natural resting arm beside torso
      const armLen = bh * 0.3;
      const hand: Point = {
        x: shoulder.x + sideSign * bh * 0.11,
        y: shoulder.y + armLen * 0.94,
      };
      const elbow: Point = {
        x: (shoulder.x + hand.x) * 0.5 + sideSign * bh * 0.02,
        y: (shoulder.y + hand.y) * 0.5,
      };
      return { elbow, hand, foundArm: false };
    }

    // Refine hand as average of ink pixels near farthest point
    let hx = 0;
    let hy = 0;
    let hc = 0;
    const snapR = Math.max(6, bh * 0.05);
    for (let y = Math.max(minY, Math.round(bestPt.y - snapR)); y <= Math.min(maxY, Math.round(bestPt.y + snapR)); y++) {
      const row = y * w;
      for (let x = Math.max(minX, Math.round(bestPt.x - snapR)); x <= Math.min(maxX, Math.round(bestPt.x + snapR)); x++) {
        if (rgba[(row + x) * 4 + 3] > 20) {
          hx += x;
          hy += y;
          hc++;
        }
      }
    }
    const hand: Point = hc > 0 ? { x: hx / hc, y: hy / hc } : bestPt;

    // Locate elbow around midpoint between shoulder & hand snapped to nearest ink band
    const midX = (shoulder.x + hand.x) * 0.5;
    const midY = (shoulder.y + hand.y) * 0.5;
    let ex = 0;
    let ey = 0;
    let ec = 0;
    const midR = Math.max(8, bestDist * 0.24);
    for (let y = Math.max(minY, Math.round(midY - midR)); y <= Math.min(maxY, Math.round(midY + midR)); y++) {
      const row = y * w;
      for (let x = Math.max(minX, Math.round(midX - midR)); x <= Math.min(maxX, Math.round(midX + midR)); x++) {
        if ((x - chestX) * sideSign < armExcludeHalf * 0.65) continue;
        if (rgba[(row + x) * 4 + 3] > 20) {
          ex += x;
          ey += y;
          ec++;
        }
      }
    }
    const elbow: Point = ec > 0 ? { x: ex / ec, y: ey / ec } : { x: midX, y: midY };
    return { elbow, hand, foundArm: true };
  };

  const leftArm = detectArmSide(lShoulderPos, -1);
  const rightArm = detectArmSide(rShoulderPos, 1);

  // 5. Legs detection (hipY .. maxY split by hipX)
  const detectLegSide = (sideSign: -1 | 1): { knee: Point; foot: Point; foundLeg: boolean } => {
    const legTop = Math.round(hipY + 4);
    const footBandTop = Math.round(minY + bh * 0.84);

    let fx = 0;
    let fy = 0;
    let fc = 0;
    let lowestY = legTop;

    for (let y = legTop; y <= maxY; y++) {
      const row = y * w;
      for (let x = minX; x <= maxX; x++) {
        if ((x - hipX) * sideSign < 0) continue;
        if (rgba[(row + x) * 4 + 3] > 20) {
          if (y > lowestY) lowestY = y;
          if (y >= footBandTop) {
            fx += x;
            fy += y;
            fc++;
          }
        }
      }
    }

    const defaultFoot: Point = {
      x: hipX + sideSign * Math.max(10, Math.min(bw * 0.28, bh * 0.14)),
      y: maxY - Math.max(3, bh * 0.02),
    };

    const foot: Point =
      fc > 0
        ? { x: fx / fc, y: Math.max(lowestY - 4, fy / fc) }
        : defaultFoot;

    const legOriginX = hipX + sideSign * Math.min(shoulderHalfW * 0.48, bw * 0.08);
    const midY = (hipY + foot.y) * 0.5;
    const kneeBand = Math.max(8, (foot.y - hipY) * 0.18);
    let kx = 0;
    let kc = 0;
    for (let y = Math.round(midY - kneeBand); y <= Math.round(midY + kneeBand); y++) {
      if (y < minY || y > maxY) continue;
      const row = y * w;
      for (let x = minX; x <= maxX; x++) {
        if ((x - hipX) * sideSign < 0) continue;
        if (rgba[(row + x) * 4 + 3] > 20) {
          kx += x;
          kc++;
        }
      }
    }

    const knee: Point = {
      x: kc > 0 ? kx / kc : (legOriginX + foot.x) * 0.5,
      y: midY,
    };

    return { knee, foot, foundLeg: fc > 0 || lowestY > hipY + bh * 0.18 };
  };

  const leftLeg = detectLegSide(-1);
  const rightLeg = detectLegSide(1);

  // Confidence & classification
  const hasArms = leftArm.foundArm || rightArm.foundArm;
  const hasLegs = leftLeg.foundLeg && rightLeg.foundLeg;
  const aspectOk = bh >= 32 && bw >= 16 && bh / Math.max(1, bw) >= 0.45;
  const detected = aspectOk && (foundSplit || hasLegs || hasArms);

  let confidence = 45;
  if (aspectOk) confidence += 20;
  if (foundSplit) confidence += 15;
  if (hasLegs) confidence += 10;
  if (hasArms) confidence += 10;
  confidence = clamp(confidence, 25, 98);

  const bodyKind: 'stickman' | 'character' | 'silhouette' = !detected
    ? 'silhouette'
    : inkDensity < 0.24
    ? 'stickman'
    : 'character';

  const summary =
    bodyKind === 'stickman'
      ? `Stickman detectado (${confidence}%)`
      : bodyKind === 'character'
      ? `Cuerpo detectado (${confidence}%)`
      : `Silueta adaptada (${confidence}%)`;

  const restBones: BoneNode[] = [
    makeBone('hip', null, hipX, hipY),
    makeBone('chest', 'hip', chestX, chestY),
    makeBone('head', 'chest', headX, headY),
    makeBone('lShoulder', 'chest', lShoulderPos.x, lShoulderPos.y),
    makeBone('lElbow', 'lShoulder', leftArm.elbow.x, leftArm.elbow.y),
    makeBone('lHand', 'lElbow', leftArm.hand.x, leftArm.hand.y),
    makeBone('rShoulder', 'chest', rShoulderPos.x, rShoulderPos.y),
    makeBone('rElbow', 'rShoulder', rightArm.elbow.x, rightArm.elbow.y),
    makeBone('rHand', 'rElbow', rightArm.hand.x, rightArm.hand.y),
    makeBone('lKnee', 'hip', leftLeg.knee.x, leftLeg.knee.y),
    makeBone('lFoot', 'lKnee', leftLeg.foot.x, leftLeg.foot.y),
    makeBone('rKnee', 'hip', rightLeg.knee.x, rightLeg.knee.y),
    makeBone('rFoot', 'rKnee', rightLeg.foot.x, rightLeg.foot.y),
  ];

  return {
    detected,
    bodyKind,
    confidence,
    summary,
    bodyHeight: bh,
    bodyWidth: bw,
    mesh,
    restBones,
  };
}

function fromDownDeg(deg: number, facing: 1 | -1): number {
  const rad = (deg * Math.PI) / 180;
  return facing === 1 ? Math.PI / 2 - rad : Math.PI / 2 + rad;
}

function fromUpDeg(deg: number, facing: 1 | -1): number {
  const rad = (deg * Math.PI) / 180;
  return facing === 1 ? -Math.PI / 2 + rad : -Math.PI / 2 - rad;
}

function segLen(a: BoneNode, b: BoneNode, fallback: number): number {
  const d = Math.hypot(b.restX - a.restX, b.restY - a.restY);
  return d > 2 ? d : fallback;
}

function smoothPulse(t: number, start: number, peak: number, end: number): number {
  if (t <= start || t >= end) return 0;
  const u = t < peak ? (t - start) / Math.max(1e-4, peak - start) : (end - t) / Math.max(1e-4, end - peak);
  return u * u * (3 - 2 * u);
}

/**
 * Generates deformed BoneNode[] positions for a given preset, normalized cycle phase [0, 1),
 * facing direction (1 right, -1 left), and motion intensity.
 */
export function evaluateBodyPresetPose(
  restBones: BoneNode[],
  bodyHeight: number,
  presetId: BodyPresetId,
  phase: number,
  facing: 1 | -1 = 1,
  intensity = 1
): BoneNode[] {
  const byId = new Map<string, BoneNode>();
  for (const b of restBones) byId.set(b.id, b);

  const rHip = byId.get('hip');
  const rChest = byId.get('chest');
  const rHead = byId.get('head');
  const rLSh = byId.get('lShoulder');
  const rLEl = byId.get('lElbow');
  const rLHa = byId.get('lHand');
  const rRSh = byId.get('rShoulder');
  const rREl = byId.get('rElbow');
  const rRHa = byId.get('rHand');
  const rLKn = byId.get('lKnee');
  const rLFo = byId.get('lFoot');
  const rRKn = byId.get('rKnee');
  const rRFo = byId.get('rFoot');

  if (!rHip || !rChest || !rHead || !rLSh || !rLEl || !rLHa || !rRSh || !rREl || !rRHa || !rLKn || !rLFo || !rRKn || !rRFo) {
    return restBones.map((b) => ({ ...b }));
  }

  const torsoLen = segLen(rHip, rChest, bodyHeight * 0.24);
  const neckLen = segLen(rChest, rHead, bodyHeight * 0.16);
  const lShLen = segLen(rChest, rLSh, bodyHeight * 0.08);
  const rShLen = segLen(rChest, rRSh, bodyHeight * 0.08);
  const lUpperLen = segLen(rLSh, rLEl, bodyHeight * 0.15);
  const lForeLen = segLen(rLEl, rLHa, bodyHeight * 0.15);
  const rUpperLen = segLen(rRSh, rREl, bodyHeight * 0.15);
  const rForeLen = segLen(rREl, rRHa, bodyHeight * 0.15);
  const lThighLen = segLen(rHip, rLKn, bodyHeight * 0.22);
  const lShinLen = segLen(rLKn, rLFo, bodyHeight * 0.22);
  const rThighLen = segLen(rHip, rRKn, bodyHeight * 0.22);
  const rShinLen = segLen(rRKn, rRFo, bodyHeight * 0.22);

  // Rest shoulder offset angles relative to chest
  const lShBaseAngle = Math.atan2(rLSh.restY - rChest.restY, rLSh.restX - rChest.restX);
  const rShBaseAngle = Math.atan2(rRSh.restY - rChest.restY, rRSh.restX - rChest.restX);
  const restTorsoAngle = Math.atan2(rChest.restY - rHip.restY, rChest.restX - rHip.restX);

  const p = ((phase % 1) + 1) % 1;
  const theta = p * Math.PI * 2;
  const amp = intensity;

  let hipOffX = 0;
  let hipOffY = 0;
  let torsoDeg = 0;
  let headTiltDeg = 0;
  let lUpperDeg = -14;
  let lForeDeg = 6;
  let rUpperDeg = 14;
  let rForeDeg = 22;
  let lThighDeg = -8;
  let lShinDeg = -10;
  let rThighDeg = 8;
  let rShinDeg = 6;

  switch (presetId) {
    case 'run': {
      const s = Math.sin(theta);
      const stride = 50 * amp;
      hipOffY = -Math.abs(s) * 0.065 * bodyHeight * amp;
      hipOffX = Math.sin(theta * 2) * 0.015 * bodyHeight * facing;
      torsoDeg = (18 + 4 * Math.cos(theta * 2)) * amp;
      headTiltDeg = -6 * amp;

      rThighDeg = stride * s;
      rShinDeg = rThighDeg - (26 + 48 * Math.max(0, -Math.sin(theta + 0.45))) * amp;

      lThighDeg = -stride * s;
      lShinDeg = lThighDeg - (26 + 48 * Math.max(0, Math.sin(theta + 0.45))) * amp;

      rUpperDeg = -44 * s * amp;
      rForeDeg = rUpperDeg + 85 * amp;

      lUpperDeg = 44 * s * amp;
      lForeDeg = lUpperDeg + 85 * amp;
      break;
    }

    case 'walk': {
      const s = Math.sin(theta);
      const stride = 28 * amp;
      hipOffY = -Math.abs(s) * 0.028 * bodyHeight * amp;
      torsoDeg = 6 * amp;
      headTiltDeg = -2 * amp;

      rThighDeg = stride * s;
      rShinDeg = rThighDeg - (8 + 22 * Math.max(0, -Math.sin(theta + 0.35))) * amp;

      lThighDeg = -stride * s;
      lShinDeg = lThighDeg - (8 + 22 * Math.max(0, Math.sin(theta + 0.35))) * amp;

      rUpperDeg = -24 * s * amp;
      rForeDeg = rUpperDeg + 20 * amp;

      lUpperDeg = 24 * s * amp;
      lForeDeg = lUpperDeg + 20 * amp;
      break;
    }

    case 'punch': {
      const wind = smoothPulse(p, 0.0, 0.22, 0.38);
      const strike = smoothPulse(p, 0.24, 0.48, 0.85);
      hipOffX = (-0.03 * wind + 0.07 * strike) * bodyHeight * facing * amp;
      hipOffY = (0.04 * wind + 0.03 * strike) * bodyHeight * amp;
      torsoDeg = (-10 * wind + 26 * strike) * amp;
      headTiltDeg = -8 * strike * amp;

      // Guard hand (back/left)
      lUpperDeg = (22 + 12 * strike) * amp;
      lForeDeg = 128;

      // Punching arm (right)
      rUpperDeg = -32 * wind + 92 * strike + 20 * (1 - wind - strike);
      rForeDeg = (-32 * wind + 92) * strike + (120 * (1 - strike));

      // Fighter stance legs
      lThighDeg = -22 * amp;
      lShinDeg = -28 * amp;
      rThighDeg = (20 + 12 * strike) * amp;
      rShinDeg = (10 - 6 * strike) * amp;
      break;
    }

    case 'crouch': {
      const dip = Math.pow(Math.sin(p * Math.PI), 0.9) * clamp(amp, 0.5, 1.35);
      hipOffY = 0.2 * dip * bodyHeight;
      hipOffX = -0.02 * dip * bodyHeight * facing;
      torsoDeg = 24 * dip;
      headTiltDeg = -10 * dip;

      lThighDeg = -10 + 62 * dip;
      lShinDeg = -10 - 52 * dip;
      rThighDeg = 10 + 64 * dip;
      rShinDeg = 8 - 54 * dip;

      lUpperDeg = -12 + 42 * dip;
      lForeDeg = 12 + 95 * dip;
      rUpperDeg = 14 + 48 * dip;
      rForeDeg = 20 + 98 * dip;
      break;
    }

    case 'wave': {
      const sway = Math.sin(theta) * amp;
      const waveArm = Math.sin(p * Math.PI * 4) * 34 * amp;
      hipOffX = sway * 0.02 * bodyHeight * facing;
      hipOffY = -Math.abs(Math.sin(theta)) * 0.015 * bodyHeight * amp;
      torsoDeg = -4 * amp + sway * 5;
      headTiltDeg = -8 * amp + Math.sin(theta) * 8 * amp;

      // Left arm relaxed
      lUpperDeg = -16 + sway * 6;
      lForeDeg = -4 + sway * 8;

      // Right arm raised high waving
      rUpperDeg = 132 * clamp(amp, 0.7, 1.15);
      rForeDeg = 148 + waveArm;

      lThighDeg = -12;
      lShinDeg = -10;
      rThighDeg = 12;
      rShinDeg = 10;
      break;
    }

    case 'jump': {
      const prep = smoothPulse(p, 0.0, 0.18, 0.34);
      const air = smoothPulse(p, 0.25, 0.54, 0.84);
      const land = smoothPulse(p, 0.78, 0.9, 1.0);
      const crouch = Math.max(prep, land * 0.85);

      hipOffY = (0.14 * crouch - 0.26 * air) * bodyHeight * amp;
      torsoDeg = 18 * crouch - 8 * air;
      headTiltDeg = -8 * air;

      lUpperDeg = -22 * crouch + 145 * air;
      lForeDeg = 55 * crouch + 155 * air;
      rUpperDeg = -16 * crouch + 150 * air;
      rForeDeg = 60 * crouch + 160 * air;

      lThighDeg = 46 * crouch + 32 * air - 10;
      lShinDeg = -45 * crouch - 48 * air - 8;
      rThighDeg = 50 * crouch + 44 * air + 10;
      rShinDeg = -45 * crouch - 38 * air + 8;
      break;
    }

    case 'kick': {
      const chamber = smoothPulse(p, 0.0, 0.22, 0.42);
      const ext = smoothPulse(p, 0.25, 0.5, 0.84);
      hipOffX = -0.04 * ext * bodyHeight * facing * amp;
      hipOffY = 0.03 * chamber * bodyHeight;
      torsoDeg = (-22 * ext - 6 * chamber) * amp;
      headTiltDeg = 12 * ext * amp;

      // Planted left leg
      lThighDeg = -16 * amp;
      lShinDeg = -14 * amp;

      // Kicking right leg
      rThighDeg = (74 * chamber + 102 * ext) * amp;
      rShinDeg = (-22 * chamber + 104 * ext) * amp;

      // Counterbalance guard arms
      lUpperDeg = 28 + 16 * ext;
      lForeDeg = 115;
      rUpperDeg = -24 * ext + 22 * (1 - ext);
      rForeDeg = 85;
      break;
    }

    case 'dance': {
      const beat = Math.sin(theta * 2);
      const groove = Math.sin(theta);
      hipOffX = groove * 0.05 * bodyHeight * facing * amp;
      hipOffY = Math.abs(beat) * 0.065 * bodyHeight * amp;
      torsoDeg = groove * 12 * amp;
      headTiltDeg = -groove * 14 * amp;

      lUpperDeg = (-28 + groove * 55 + beat * 18) * amp;
      lForeDeg = lUpperDeg + (78 + beat * 24) * amp;
      rUpperDeg = (28 + groove * 55 - beat * 18) * amp;
      rForeDeg = rUpperDeg + (78 - beat * 24) * amp;

      lThighDeg = -14 + Math.max(0, groove) * 28 * amp;
      lShinDeg = lThighDeg - (14 + Math.abs(beat) * 24) * amp;
      rThighDeg = 14 + Math.max(0, -groove) * 28 * amp;
      rShinDeg = rThighDeg - (14 + Math.abs(beat) * 24) * amp;
      break;
    }
  }

  // Forward Kinematics assembly
  const hipX = rHip.restX + hipOffX;
  const hipY = rHip.restY + hipOffY;

  const tAngle = fromUpDeg(torsoDeg, facing);
  const chestX = hipX + Math.cos(tAngle) * torsoLen;
  const chestY = hipY + Math.sin(tAngle) * torsoLen;

  const hAngle = fromUpDeg(torsoDeg + headTiltDeg, facing);
  const headX = chestX + Math.cos(hAngle) * neckLen;
  const headY = chestY + Math.sin(hAngle) * neckLen;

  // Rotate shoulder sockets rigidly with torso delta
  const torsoDelta = tAngle - restTorsoAngle;
  const lShX = chestX + Math.cos(lShBaseAngle + torsoDelta) * lShLen;
  const lShY = chestY + Math.sin(lShBaseAngle + torsoDelta) * lShLen;
  const rShX = chestX + Math.cos(rShBaseAngle + torsoDelta) * rShLen;
  const rShY = chestY + Math.sin(rShBaseAngle + torsoDelta) * rShLen;

  // Left arm
  const lUpRad = fromDownDeg(lUpperDeg, facing);
  const lElX = lShX + Math.cos(lUpRad) * lUpperLen;
  const lElY = lShY + Math.sin(lUpRad) * lUpperLen;
  const lFoRad = fromDownDeg(lForeDeg, facing);
  const lHaX = lElX + Math.cos(lFoRad) * lForeLen;
  const lHaY = lElY + Math.sin(lFoRad) * lForeLen;

  // Right arm
  const rUpRad = fromDownDeg(rUpperDeg, facing);
  const rElX = rShX + Math.cos(rUpRad) * rUpperLen;
  const rElY = rShY + Math.sin(rUpRad) * rUpperLen;
  const rFoRad = fromDownDeg(rForeDeg, facing);
  const rHaX = rElX + Math.cos(rFoRad) * rForeLen;
  const rHaY = rElY + Math.sin(rFoRad) * rForeLen;

  // Left leg
  const lThRad = fromDownDeg(lThighDeg, facing);
  const lKnX = hipX + Math.cos(lThRad) * lThighLen;
  const lKnY = hipY + Math.sin(lThRad) * lThighLen;
  const lShRad = fromDownDeg(lShinDeg, facing);
  const lFoX = lKnX + Math.cos(lShRad) * lShinLen;
  const lFoY = lKnY + Math.sin(lShRad) * lShinLen;

  // Right leg
  const rThRad = fromDownDeg(rThighDeg, facing);
  const rKnX = hipX + Math.cos(rThRad) * rThighLen;
  const rKnY = hipY + Math.sin(rThRad) * rThighLen;
  const rShRad = fromDownDeg(rShinDeg, facing);
  const rFoX = rKnX + Math.cos(rShRad) * rShinLen;
  const rFoY = rKnY + Math.sin(rShRad) * rShinLen;

  const posedMap: Record<string, Point> = {
    hip: { x: hipX, y: hipY },
    chest: { x: chestX, y: chestY },
    head: { x: headX, y: headY },
    lShoulder: { x: lShX, y: lShY },
    lElbow: { x: lElX, y: lElY },
    lHand: { x: lHaX, y: lHaY },
    rShoulder: { x: rShX, y: rShY },
    rElbow: { x: rElX, y: rElY },
    rHand: { x: rHaX, y: rHaY },
    lKnee: { x: lKnX, y: lKnY },
    lFoot: { x: lFoX, y: lFoY },
    rKnee: { x: rKnX, y: rKnY },
    rFoot: { x: rFoX, y: rFoY },
  };

  return restBones.map((b) => {
    const pPt = posedMap[b.id];
    return pPt ? { ...b, x: pPt.x, y: pPt.y } : { ...b };
  });
}
