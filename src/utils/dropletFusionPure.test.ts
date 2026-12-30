import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DROPLET_MAX_COUNT,
  computeDropletFusionK,
  dropletSmoothUnionDistance,
  findFusedDropletPairs,
  packDropletUniforms,
  sminPoly,
  type DropletCircle,
} from './dropletFusionPure';

test('sminPoly blends smoothly below hard min when distances are within k', () => {
  const hardMin = Math.min(10, 12);
  const smooth = sminPoly(10, 12, 30);
  assert.ok(smooth < hardMin, `expected smooth (${smooth}) < hardMin (${hardMin})`);
  // Far outside k, smooth min equals hard min exactly
  assert.equal(sminPoly(5, 50, 20), 5);
});

test('computeDropletFusionK scales with radius and clamps sensibly', () => {
  assert.ok(computeDropletFusionK(24) >= 30);
  assert.equal(computeDropletFusionK(4), 18);
  assert.equal(computeDropletFusionK(100), 52);
});

test('dropletSmoothUnionDistance creates a negative liquid bridge between close circles', () => {
  const droplets: DropletCircle[] = [
    { id: 'a', cx: 100, cy: 100, radius: 24, tintKind: 0, pressed: 0 },
    { id: 'b', cx: 162, cy: 100, radius: 24, tintKind: 0, pressed: 0 }, // gap = 14px
  ];
  const k = computeDropletFusionK(24);
  const midD = dropletSmoothUnionDistance(131, 100, droplets, k);
  // Hard distance at midpoint is +7px outside both circles, smooth union bridges it negative!
  assert.ok(midD < 0, `expected liquid bridge SDF < 0 at midpoint, got ${midD}`);
});

test('findFusedDropletPairs detects close droplets and ignores far ones', () => {
  const droplets: DropletCircle[] = [
    { id: 'gear', cx: 100, cy: 100, radius: 28, tintKind: 2, pressed: 0 },
    { id: 'add-frame', cx: 160, cy: 100, radius: 24, tintKind: 0, pressed: 0 }, // gap = 8px
    { id: 'far', cx: 500, cy: 500, radius: 24, tintKind: 0, pressed: 0 },
  ];
  const pairs = findFusedDropletPairs(droplets);
  assert.equal(pairs.length, 1);
  assert.equal(pairs[0].a, 'gear');
  assert.equal(pairs[0].b, 'add-frame');
  assert.ok(pairs[0].bridgeStrength > 0.6);
});

test('packDropletUniforms scales positions and caps count safely', () => {
  const droplets: DropletCircle[] = Array.from({ length: DROPLET_MAX_COUNT + 5 }, (_, idx) => ({
    id: `btn-${idx}`,
    cx: 40 + idx * 10,
    cy: 80,
    radius: 24,
    tintKind: idx === 0 ? 2 : 0,
    pressed: idx === 1 ? 1 : 0,
  }));
  const packed = packDropletUniforms(droplets, 2);
  assert.equal(packed.count, DROPLET_MAX_COUNT);
  assert.equal(packed.circles[0], 80); // cx * 2
  assert.equal(packed.circles[1], 160); // cy * 2
  assert.equal(packed.circles[2], 48); // radius * 2
  assert.equal(packed.circles[3], 2); // tintKind gear
  assert.equal(packed.meta[4], 1); // btn-1 pressed
  assert.ok(packed.smoothK > 40);
});
