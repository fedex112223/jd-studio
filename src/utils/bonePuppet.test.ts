import test from 'node:test';
import assert from 'node:assert/strict';
import { computeAlphaDistanceField, hitTestPuppetMesh, PuppetMeshData } from './bonePuppet';

test('computeAlphaDistanceField returns zero on ink and increasing distances outside', () => {
  const w = 32;
  const h = 32;
  const data = new Uint8ClampedArray(w * h * 4);
  // Solid 8x8 ink block centered at [12..19, 12..19]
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
