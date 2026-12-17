import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePerspectiveShadowExtent,
  computeRequiredPaddingForPerspective,
  computeSkewPixels,
  detectOpaqueContentBounds,
  inverseSampleShadowRow,
  PerspectiveShadowSpec,
  projectPointPerspectiveShadow,
} from './perspectiveShadow';
import { PerspectiveShadowConfig } from '../types/animation';

test('detectOpaqueContentBounds isolates opaque pixels inside padded source', () => {
  const w = 20;
  const h = 20;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 4; y <= 14; y++) {
    for (let x = 6; x <= 12; x++) {
      const o = (y * w + x) * 4;
      rgba[o] = 255;
      rgba[o + 3] = 255;
    }
  }
  const b = detectOpaqueContentBounds(rgba, w, h);
  assert.equal(b.empty, false);
  assert.equal(b.minX, 6);
  assert.equal(b.maxX, 12);
  assert.equal(b.minY, 4);
  assert.equal(b.maxY, 14);
  assert.equal(b.height, 11);
  assert.equal(b.centerX, 9.5);
});

test('perspective shadow anchors feet at base and tapers width by perspective', () => {
  const spec: PerspectiveShadowSpec = {
    width: 100,
    height: 100,
    content: { minX: 20, maxX: 80, minY: 10, maxY: 90, centerX: 50, height: 81, empty: false },
    anchorX: 50,
    anchorY: 90,
    skewPx: 40,
    length: 0.5,
    perspective: -0.4,
    direction: 'back',
    offsetX: 0,
    offsetY: 0,
    distanceFade: 0.5,
    blur: 8,
    opacity: 0.6,
  };

  // Foot pixel stays grounded at anchorY
  const foot = projectPointPerspectiveShadow(70, 90, spec);
  assert.equal(foot.dy, 90);
  assert.equal(foot.dx, 70);
  assert.equal(foot.t, 0);

  // Head pixel projects backward (upward) with positive skew & narrower width
  const head = projectPointPerspectiveShadow(70, 10, spec);
  assert.ok(head.dy < 90);
  assert.ok(head.widthScale < 1);
  assert.ok(head.fadeAlpha < foot.fadeAlpha);
});

test('front direction casts shadow downward in front of feet', () => {
  const spec: PerspectiveShadowSpec = {
    width: 100,
    height: 100,
    content: { minX: 20, maxX: 80, minY: 10, maxY: 90, centerX: 50, height: 81, empty: false },
    anchorX: 50,
    anchorY: 90,
    skewPx: -25,
    length: 0.6,
    perspective: 0.45,
    direction: 'front',
    offsetX: 0,
    offsetY: 0,
    distanceFade: 0.4,
    blur: 6,
    opacity: 0.6,
  };

  const head = projectPointPerspectiveShadow(70, 10, spec);
  assert.ok(head.dy > 90);
  assert.ok(head.widthScale > 1);

  // Inverse mapping recovers original source row cleanly
  const inv = inverseSampleShadowRow(head.dy, spec);
  assert.ok(inv !== null);
  assert.ok(Math.abs(inv!.sy - 10) < 0.05);
});

test('computeRequiredPaddingForPerspective expands padding when shadow stretches far', () => {
  const cfg: PerspectiveShadowConfig = {
    enabled: true,
    color: '#0f172a',
    direction: 'back',
    angle: 55,
    length: 1.1,
    perspective: -0.3,
    offsetX: 20,
    offsetY: 0,
    blur: 14,
    opacity: 0.6,
    distanceFade: 0.5,
  };
  const skew = computeSkewPixels(cfg.angle, 200, cfg.length);
  assert.ok(skew > 200);
  const extent = computePerspectiveShadowExtent(160, 200, cfg);
  assert.ok(extent.right > 200);
  const pad = computeRequiredPaddingForPerspective(160, 200, cfg, 84);
  assert.ok(pad > 84 && pad <= 340);
});
