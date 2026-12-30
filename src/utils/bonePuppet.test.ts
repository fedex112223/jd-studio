import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAlphaDistanceField,
  hitTestPuppetMesh,
  PuppetMeshData,
  solveBoneIK,
} from './bonePuppet';
import {
  buildPrecisionMeshFromRgba,
  computeDeformedMeshVerticesCore,
} from './puppetMeshCore';
import { detectBodyBonesFromRgba } from './bodyDetector';
import { BoneNode } from '../types/animation';

function fillRect(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number
) {
  for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(h - 1, Math.floor(y1)); y++) {
    for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(w - 1, Math.floor(x1)); x++) {
      const idx = (y * w + x) * 4;
      data[idx] = 30;
      data[idx + 1] = 20;
      data[idx + 2] = 60;
      data[idx + 3] = 255;
    }
  }
}

function drawCapsule(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  r: number
) {
  const vx = bx - ax;
  const vy = by - ay;
  const v2 = vx * vx + vy * vy || 1;
  const minX = Math.max(0, Math.floor(Math.min(ax, bx) - r - 1));
  const maxX = Math.min(w - 1, Math.ceil(Math.max(ax, bx) + r + 1));
  const minY = Math.max(0, Math.floor(Math.min(ay, by) - r - 1));
  const maxY = Math.min(h - 1, Math.ceil(Math.max(ay, by) + r + 1));

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / v2));
      const px = ax + vx * t;
      const py = ay + vy * t;
      if (Math.hypot(x - px, y - py) <= r) {
        const idx = (y * w + x) * 4;
        data[idx] = 220;
        data[idx + 1] = 50;
        data[idx + 2] = 120;
        data[idx + 3] = 255;
      }
    }
  }
}

function buildGarnetLikeCharacter(w = 240, h = 280): Uint8ClampedArray {
  const data = new Uint8ClampedArray(w * h * 4);
  // Wide square-rounded afro hair (top)
  fillRect(data, w, h, 72, 18, 168, 92);
  // Face + neck
  fillRect(data, w, h, 102, 74, 138, 106);
  fillRect(data, w, h, 113, 100, 127, 116);
  // Shoulders & chest + waist
  fillRect(data, w, h, 96, 114, 144, 148);
  fillRect(data, w, h, 104, 148, 136, 174);
  // Hips / upper thighs + split left & right legs (wide gap between legs)
  fillRect(data, w, h, 90, 174, 150, 198);
  drawCapsule(data, w, h, 102, 194, 84, 266, 11);
  drawCapsule(data, w, h, 138, 194, 156, 266, 11);
  // Left arm angled slightly out
  drawCapsule(data, w, h, 98, 122, 68, 152, 7);
  drawCapsule(data, w, h, 68, 152, 54, 128, 7);
  // Right arm bent upward close to hair, separated by clear >= 8px white air gap from hair right edge (x=168)!
  // Shoulder (142,122) -> Elbow (172,148) -> Raised Hand (182,82).
  // Hair ends at x=168, hand right-arm center is x=182 with r=7 => x in [175..189], leaving clean 6px white gap [169..174]!
  drawCapsule(data, w, h, 142, 122, 172, 148, 7);
  drawCapsule(data, w, h, 172, 148, 182, 82, 7);
  return data;
}

test('computeAlphaDistanceField returns zero on ink and increasing distances outside', () => {
  const w = 32;
  const h = 32;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 12; y <= 19; y++) {
    for (let x = 12; x <= 19; x++) {
      const idx = (y * w + x) * 4;
      data[idx] = 255;
      data[idx + 3] = 255;
    }
  }

  const sdf = computeAlphaDistanceField(data, w, h, 0, 0, w, h, 12);
  assert.equal(sdf.sample(15, 15), 0);
  const nearDist = sdf.sample(10, 15);
  const farDist = sdf.sample(2, 15);
  assert.ok(nearDist > 0 && nearDist < farDist, `expected near (${nearDist}) < far (${farDist})`);
  assert.ok(sdf.edgeCrossesInk(4, 15, 28, 15, 1.2), 'edge crossing through center should detect ink');
  assert.equal(sdf.edgeCrossesInk(1, 2, 30, 2, 1.2), false, 'edge along empty top border should not cross ink');
});

test('hitTestPuppetMesh hits inside triangulated geometry and rejects outside bounds', () => {
  const mesh: PuppetMeshData = {
    sourceCanvas: {} as HTMLCanvasElement,
    layerId: 'layer-test',
    bounds: { x: 10, y: 10, width: 50, height: 50 },
    cols: 1,
    rows: 1,
    restVertices: [
      { x: 10, y: 10 },
      { x: 60, y: 10 },
      { x: 60, y: 60 },
      { x: 10, y: 60 },
    ],
    activeCells: [true],
    triangles: [
      [0, 1, 2],
      [0, 2, 3],
    ],
    triangleRegionIds: [0, 0],
    vertexRegionIds: [0, 0, 0, 0],
    regionCount: 1,
    contourEdges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ],
  };

  assert.equal(hitTestPuppetMesh(mesh, 35, 35), true);
  assert.equal(hitTestPuppetMesh(mesh, 20, 50), true);
  assert.equal(hitTestPuppetMesh(mesh, 90, 90), false);
  assert.equal(hitTestPuppetMesh(mesh, -5, 30), false);
});

test('millimetric mesh hugs silhouette tightly and splits triangles across white air gaps', () => {
  const w = 240;
  const h = 280;
  const data = buildGarnetLikeCharacter(w, h);
  const mesh = buildPrecisionMeshFromRgba(data, w, h, 'char-layer');
  assert.ok(mesh, 'mesh should build from character RGBA');

  const sdf = computeAlphaDistanceField(data, w, h, 0, 0, w, h, 12);

  // 1. Every contour vertex must hug within 2.5px of actual drawn ink
  let maxContourDist = 0;
  for (const [a, b] of mesh.contourEdges) {
    maxContourDist = Math.max(
      maxContourDist,
      sdf.sample(mesh.restVertices[a].x, mesh.restVertices[a].y),
      sdf.sample(mesh.restVertices[b].x, mesh.restVertices[b].y)
    );
  }
  assert.ok(
    maxContourDist <= 2.6,
    `expected tight silhouette hug <= 2.6px, got ${maxContourDist.toFixed(2)}px`
  );

  // 2. NO triangle should bridge across the white gap between hair (x <= 168) and raised right hand (x >= 175)
  let bridgingHairHandTris = 0;
  for (const [i0, i1, i2] of mesh.triangles) {
    const pts = [mesh.restVertices[i0], mesh.restVertices[i1], mesh.restVertices[i2]];
    const hasHairSide = pts.some((p) => p.y < 92 && p.x <= 168.5);
    const hasHandSide = pts.some((p) => p.y < 95 && p.x >= 174.5);
    if (hasHairSide && hasHandSide) {
      bridgingHairHandTris += 1;
    }
  }
  assert.equal(
    bridgingHairHandTris,
    0,
    'expected 0 triangles bridging white air gap between hair and raised right hand'
  );

  // 3. NO triangle should bridge across the white gap between left and right legs (around x=120, y in 215..255)
  let bridgingLegTris = 0;
  for (const [i0, i1, i2] of mesh.triangles) {
    const pts = [mesh.restVertices[i0], mesh.restVertices[i1], mesh.restVertices[i2]];
    const minPx = Math.min(pts[0].x, pts[1].x, pts[2].x);
    const maxPx = Math.max(pts[0].x, pts[1].x, pts[2].x);
    const avgY = (pts[0].y + pts[1].y + pts[2].y) / 3;
    if (avgY >= 218 && avgY <= 258 && minPx <= 113 && maxPx >= 127) {
      bridgingLegTris += 1;
    }
  }
  assert.equal(bridgingLegTris, 0, 'expected 0 triangles bridging empty space between legs');
});

test('geodesic air-gap-isolated skinning prevents right arm movement from deforming afro hair', () => {
  const w = 240;
  const h = 280;
  const data = buildGarnetLikeCharacter(w, h);
  const mesh = buildPrecisionMeshFromRgba(data, w, h, 'char-layer');
  assert.ok(mesh);

  const restBones: BoneNode[] = [
    { id: 'hip', parentId: null, restX: 120, restY: 178, x: 120, y: 178 },
    { id: 'chest', parentId: 'hip', restX: 120, restY: 126, x: 120, y: 126 },
    { id: 'head', parentId: 'chest', restX: 120, restY: 60, x: 120, y: 60 },
    { id: 'rShoulder', parentId: 'chest', restX: 142, restY: 122, x: 142, y: 122 },
    { id: 'rElbow', parentId: 'rShoulder', restX: 172, restY: 148, x: 172, y: 148 },
    // Move right hand 45px to the right while rest position was right next to hair
    { id: 'rHand', parentId: 'rElbow', restX: 182, restY: 82, x: 224, y: 98 },
  ];

  const deformed = computeDeformedMeshVerticesCore(mesh, restBones, 12, 2.8);

  // Measure hair displacement on the right edge of afro closest to the hand (x in [145..168], y in [45..90])
  let maxHairDisp = 0;
  let hairCount = 0;
  let maxHandDisp = 0;
  for (let i = 0; i < mesh.restVertices.length; i++) {
    const rv = mesh.restVertices[i];
    const dv = deformed[i];
    const disp = Math.hypot(dv.x - rv.x, dv.y - rv.y);
    if (rv.x >= 145 && rv.x <= 168 && rv.y >= 45 && rv.y <= 90) {
      hairCount++;
      if (disp > maxHairDisp) maxHairDisp = disp;
    }
    if (rv.x >= 176 && rv.y >= 75 && rv.y <= 95) {
      if (disp > maxHandDisp) maxHandDisp = disp;
    }
  }

  assert.ok(hairCount > 10, 'should inspect multiple right-side hair vertices');
  assert.ok(
    maxHairDisp < 0.75,
    `moving right hand by +42px must NOT warp hair across air gap (got ${maxHairDisp.toFixed(2)}px)`
  );
  assert.ok(
    maxHandDisp > 28,
    `hand vertices should move cleanly with right hand bone (got ${maxHandDisp.toFixed(2)}px)`
  );
});

test('disconnected un-boned detail island follows nearest head segment smoothly', () => {
  const w = 120;
  const h = 140;
  const data = new Uint8ClampedArray(w * h * 4);
  // Head/body block at x=[30..90], y=[40..120]
  fillRect(data, w, h, 30, 40, 90, 120);
  // Disconnected crown/brow floating cleanly 10px above head at y=[14..26]
  fillRect(data, w, h, 46, 14, 74, 26);

  const mesh = buildPrecisionMeshFromRgba(data, w, h, 'char-layer');
  assert.ok(mesh);
  assert.ok(mesh.regionCount >= 2, 'floating crown should form a separate air-gap region');

  const bones: BoneNode[] = [
    { id: 'hip', parentId: null, restX: 60, restY: 105, x: 60, y: 105 },
    { id: 'head', parentId: 'hip', restX: 60, restY: 55, x: 84, y: 55 },
  ];

  const deformed = computeDeformedMeshVerticesCore(mesh, bones);
  let crownDx = 0;
  let crownCnt = 0;
  for (let i = 0; i < mesh.restVertices.length; i++) {
    const rv = mesh.restVertices[i];
    if (rv.y <= 28) {
      crownDx += deformed[i].x - rv.x;
      crownCnt++;
    }
  }
  assert.ok(crownCnt > 0);
  const avgCrownDx = crownDx / crownCnt;
  assert.ok(
    avgCrownDx > 10,
    `un-boned floating accessory near head should follow head motion cleanly (got dx=${avgCrownDx.toFixed(2)})`
  );
});

test('solveBoneIK stops limb chains at chest/hip hub so moving hand does not yank head or torso', () => {
  const bones: BoneNode[] = [
    { id: 'hip', parentId: null, restX: 100, restY: 180, x: 100, y: 180 },
    { id: 'chest', parentId: 'hip', restX: 100, restY: 120, x: 100, y: 120 },
    { id: 'head', parentId: 'chest', restX: 100, restY: 60, x: 100, y: 60 },
    { id: 'lShoulder', parentId: 'chest', restX: 80, restY: 118, x: 80, y: 118 },
    { id: 'lHand', parentId: 'lShoulder', restX: 55, restY: 150, x: 55, y: 150 },
    { id: 'rShoulder', parentId: 'chest', restX: 120, restY: 118, x: 120, y: 118 },
    { id: 'rElbow', parentId: 'rShoulder', restX: 145, restY: 138, x: 145, y: 138 },
    { id: 'rHand', parentId: 'rElbow', restX: 165, restY: 110, x: 165, y: 110 },
  ];

  const solved = solveBoneIK(bones, 'rHand', 195, 145, true);
  const byId = new Map(solved.map((b) => [b.id, b]));

  assert.equal(byId.get('hip')!.x, 100);
  assert.equal(byId.get('chest')!.x, 100);
  assert.equal(byId.get('head')!.x, 100);
  assert.equal(byId.get('lShoulder')!.x, 80);
  assert.equal(byId.get('lHand')!.x, 55);
  assert.equal(byId.get('rShoulder')!.x, 120);
  assert.ok(byId.get('rHand')!.x > 170, 'right hand should move toward IK target');
});

test('detectBodyBonesFromRgba ignores wide afro hair above neck when locating arms and snaps joints to ink', () => {
  const w = 240;
  const h = 280;
  const data = buildGarnetLikeCharacter(w, h);
  const res = detectBodyBonesFromRgba(data, w, h);
  assert.ok(res, 'should detect biped character');
  assert.equal(res.detected, true);

  const byId = new Map(res.restBones.map((b) => [b.id, b]));
  const rHand = byId.get('rHand')!;
  const rElbow = byId.get('rElbow')!;
  const lHand = byId.get('lHand')!;

  // Right hand should sit on the raised right arm (x >= 173), NOT inside the wide hair (x <= 168)
  assert.ok(
    rHand.restX >= 173,
    `expected rHand.restX >= 173 on raised arm, got ${rHand.restX.toFixed(1)}`
  );
  // Left hand should sit on the bent left arm (x <= 70), NOT inside the hair top corner
  assert.ok(
    lHand.restX <= 72 && lHand.restY >= 110,
    `expected lHand on left arm below hair, got (${lHand.restX.toFixed(1)}, ${lHand.restY.toFixed(1)})`
  );
  // Elbow should snap right onto inked arm pixels
  const ePx = (Math.round(rElbow.restY) * w + Math.round(rElbow.restX)) * 4 + 3;
  assert.ok(
    data[ePx] > 20,
    `expected rElbow (${rElbow.restX.toFixed(1)}, ${rElbow.restY.toFixed(1)}) to sit on solid ink`
  );
});
