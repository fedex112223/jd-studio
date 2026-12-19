import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WATERCOLOR_TEXTURE_BRUSH_IDS,
  WATERCOLOR_TEXTURE_PRESETS,
  computeAdaptiveStabilizedPoint,
  computeDynamicStrokeWidth,
  computeLocalStrokeWidth,
  isWatercolorTextureBrush,
  sampleArcLengthStamps,
  smoothAndResamplePath,
} from './brushEngineHelpers';
import { BRUSH_PRESETS } from '../data/presets';

test('smoothAndResamplePath creates continuous uniform arc-length samples and interpolates pointWidths', () => {
  const raw = [
    { x: 0, y: 0 },
    { x: 40, y: 0 },
    { x: 80, y: 40 },
    { x: 140, y: 40 },
  ];
  const widths = [6, 12, 18, 8];
  const res = smoothAndResamplePath(raw, 4, widths);

  assert.ok(res.points.length > 25, 'expected dense uniform arc-length samples');
  assert.ok(res.widths !== null && res.widths.length === res.points.length, 'widths match points');
  assert.equal(res.cumDist.length, res.points.length);
  assert.equal(res.cumDist[0], 0);
  assert.ok(Math.abs(res.points[0].x - 0) < 0.01 && Math.abs(res.points[0].y - 0) < 0.01);
  assert.ok(
    Math.abs(res.points[res.points.length - 1].x - 140) < 0.01 &&
      Math.abs(res.points[res.points.length - 1].y - 40) < 0.01
  );

  // Interior segment spacing should be uniform (~4px)
  for (let i = 1; i < res.cumDist.length - 1; i++) {
    const step = res.cumDist[i] - res.cumDist[i - 1];
    assert.ok(Math.abs(step - 4) < 0.25, `expected uniform ~4px step at ${i}, got ${step}`);
  }

  // Sharp corner (40,0) -> (80,40) should be smoothed smoothly, never overshooting bounds
  for (const pt of res.points) {
    assert.ok(pt.x >= -0.01 && pt.x <= 140.01);
    assert.ok(pt.y >= -0.01 && pt.y <= 40.01);
  }
});

test('smoothAndResamplePath handles single points and duplicate vertices cleanly', () => {
  const single = smoothAndResamplePath([{ x: 15, y: 25 }], 2.5, [10]);
  assert.equal(single.points.length, 1);
  assert.equal(single.totalLen, 0);

  const duped = smoothAndResamplePath(
    [
      { x: 10, y: 10 },
      { x: 10, y: 10 },
      { x: 10, y: 10 },
    ],
    2.5,
    [8, 8, 8]
  );
  assert.equal(duped.points.length, 1);
  assert.equal(duped.totalLen, 0);
});

test('computeLocalStrokeWidth never stretches taper across stroke length', () => {
  const shortBody = computeLocalStrokeWidth({
    baseWidth: 16,
    strokeWidth: 16,
    s: 80,
    totalLen: 200,
    taperStart: 0.2,
    taperEnd: 0.2,
  });
  const longBody = computeLocalStrokeWidth({
    baseWidth: 16,
    strokeWidth: 16,
    s: 80,
    totalLen: 1800,
    taperStart: 0.2,
    taperEnd: 0.2,
  });

  // Beyond localized tip zone (~24px), width must equal finger/base width regardless of total stroke length
  assert.equal(shortBody, 16);
  assert.equal(longBody, 16);

  // Near start tip (s = 8px), taper shape must also match across different total stroke lengths
  const shortStart = computeLocalStrokeWidth({
    baseWidth: 16,
    strokeWidth: 16,
    s: 8,
    totalLen: 200,
    taperStart: 0.2,
    taperEnd: 0.2,
  });
  const longStart = computeLocalStrokeWidth({
    baseWidth: 16,
    strokeWidth: 16,
    s: 8,
    totalLen: 1800,
    taperStart: 0.2,
    taperEnd: 0.2,
  });
  assert.ok(Math.abs(shortStart - longStart) < 1e-6);
  assert.ok(shortStart < 16 && shortStart > 3.2);
});

test('sampleArcLengthStamps preserves prefix stamps without stretching when extending stroke', () => {
  const shortRaw = [
    { x: 0, y: 0 },
    { x: 300, y: 0 },
  ];
  const longRaw = [
    { x: 0, y: 0 },
    { x: 300, y: 0 },
    { x: 1500, y: 0 },
  ];

  const shortPath = smoothAndResamplePath(shortRaw, 2.5);
  const longPath = smoothAndResamplePath(longRaw, 2.5);

  const shortStamps = sampleArcLengthStamps(
    shortPath.points,
    shortPath.cumDist,
    () => 14,
    15,
    false
  );
  const longStamps = sampleArcLengthStamps(
    longPath.points,
    longPath.cumDist,
    () => 14,
    15,
    false
  );

  // Short 300px line with step 15 -> 21 stamps (0, 15, ..., 300)
  // Long 1500px line with step 15 -> 101 stamps (0, 15, ..., 1500)
  assert.equal(shortStamps.length, 21);
  assert.equal(longStamps.length, 101);

  for (let k = 0; k < 18; k++) {
    assert.equal(shortStamps[k].stampIndex, longStamps[k].stampIndex);
    assert.ok(Math.abs(shortStamps[k].x - longStamps[k].x) < 0.01);
    assert.ok(Math.abs(shortStamps[k].y - longStamps[k].y) < 0.01);
    assert.ok(Math.abs(shortStamps[k].dist - longStamps[k].dist) < 0.01);
  }
});

test('10 watercolor texture brush presets are properly registered under Pintura y Acuarela', () => {
  assert.equal(WATERCOLOR_TEXTURE_BRUSH_IDS.length, 10);
  assert.equal(WATERCOLOR_TEXTURE_PRESETS.length, 10);

  const uniqueIds = new Set(WATERCOLOR_TEXTURE_PRESETS.map((p) => p.id));
  assert.equal(uniqueIds.size, 10);

  for (const preset of WATERCOLOR_TEXTURE_PRESETS) {
    assert.equal(preset.category, 'Pintura y Acuarela');
    assert.equal(isWatercolorTextureBrush(preset.id), true);
    assert.ok(BRUSH_PRESETS.some((bp) => bp.id === preset.id), `Missing ${preset.id} in BRUSH_PRESETS`);
  }

  assert.equal(isWatercolorTextureBrush('gpen'), false);
  assert.equal(isWatercolorTextureBrush('watercolor'), false);
});

test('computeAdaptiveStabilizedPoint suppresses slow jitter and catches up on fast sweeps', () => {
  const rawPass = computeAdaptiveStabilizedPoint({ x: 10, y: 10 }, { x: 25, y: 30 }, 0, true);
  assert.deepEqual(rawPass, { x: 25, y: 30 });

  const slowStep = computeAdaptiveStabilizedPoint({ x: 0, y: 0 }, { x: 2, y: 0 }, 8, true);
  const fastStep = computeAdaptiveStabilizedPoint({ x: 0, y: 0 }, { x: 50, y: 0 }, 8, true);

  const slowRatio = slowStep.x / 2;
  const fastRatio = fastStep.x / 50;
  assert.ok(slowRatio < 0.4, `expected strong jitter damping for tiny move, got ratio=${slowRatio}`);
  assert.ok(fastRatio > 0.75, `expected low-lag catch-up for fast sweep, got ratio=${fastRatio}`);
  assert.ok(fastRatio > slowRatio);
});

test('computeDynamicStrokeWidth responds smoothly to stylus pressure and stroke velocity', () => {
  const lightPen = computeDynamicStrokeWidth({
    baseWidth: 12,
    prevWidth: 12,
    pointerType: 'pen',
    pressure: 0.1,
    pressureSensitivity: 0.9,
    velocityDynamics: true,
    stepDist: 4,
    stabilizerLevel: 2,
  });
  const heavyPen = computeDynamicStrokeWidth({
    baseWidth: 12,
    prevWidth: 12,
    pointerType: 'pen',
    pressure: 0.95,
    pressureSensitivity: 0.9,
    velocityDynamics: true,
    stepDist: 4,
    stabilizerLevel: 2,
  });
  assert.ok(lightPen < heavyPen, `expected light pen (${lightPen}) < heavy pen (${heavyPen})`);

  const slowMouse = computeDynamicStrokeWidth({
    baseWidth: 10,
    prevWidth: 10,
    pointerType: 'mouse',
    pressure: 0,
    pressureSensitivity: 0.8,
    velocityDynamics: true,
    stepDist: 1,
    stabilizerLevel: 1,
  });
  const fastMouse = computeDynamicStrokeWidth({
    baseWidth: 10,
    prevWidth: 10,
    pointerType: 'mouse',
    pressure: 0,
    pressureSensitivity: 0.8,
    velocityDynamics: true,
    stepDist: 40,
    stabilizerLevel: 1,
  });
  assert.ok(fastMouse < slowMouse, `expected fast stroke (${fastMouse}) thinner than slow (${slowMouse})`);

  const invisible = computeDynamicStrokeWidth({
    baseWidth: 18,
    prevWidth: 18,
    pointerType: 'pen',
    pressure: 1,
    pressureSensitivity: 1,
    velocityDynamics: true,
    stepDist: 2,
    stabilizerLevel: 0,
    isInvisible: true,
  });
  assert.equal(invisible, 2);
});

