import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAnimatedPreviewGradient,
  buildCssGradient,
  buildTonalRamp,
  computeAnimatedDynamicScale,
  createWheelGeometry,
  describeColorTemperature,
  evaluateAnimatedColorAt,
  extractPaletteFromImageData,
  getContrastRatio,
  hexToHsv,
  hexToRgb,
  hitTestColorWheel,
  hsvToHex,
  hsvToWheelPoints,
  interpolateGradientStops,
  normalizeAnimatedColorConfig,
  normalizeHex,
  pushColorMemory,
  rgbToHex,
  shiftColorTemperature,
  svPointToSV,
  togglePinnedColor,
  wheelPointToHue,
} from './smartColorEngine.ts';
import {
  getFallbackToolForSimpleMode,
  isAllowedFloatingActionInMode,
  isEssentialSimpleTool,
  SIMPLE_MODE_GEAR_TABS,
} from './studioMode.ts';

test('normalizeHex, hexToRgb, rgbToHex & HSV round-trip accurately', () => {
  assert.equal(normalizeHex('#F0A'), '#ff00aa');
  assert.equal(normalizeHex('38BDF8ff'), '#38bdf8');
  assert.equal(normalizeHex('not-a-color'), null);

  const samples = ['#ef4444', '#22c55e', '#38bdf8', '#facc15', '#ffffff', '#000000', '#7c3aed'];
  for (const hex of samples) {
    const rgb = hexToRgb(hex);
    assert.equal(rgbToHex(rgb.r, rgb.g, rgb.b), hex);
    const hsv = hexToHsv(hex);
    const round = hsvToHex(hsv.h, hsv.s, hsv.v);
    const rRgb = hexToRgb(round);
    assert.ok(Math.abs(rRgb.r - rgb.r) <= 2, `${hex} R diff`);
    assert.ok(Math.abs(rRgb.g - rgb.g) <= 2, `${hex} G diff`);
    assert.ok(Math.abs(rRgb.b - rgb.b) <= 2, `${hex} B diff`);
  }
});

test('Color Wheel geometry hit-testing and coordinate conversions work cleanly', () => {
  const geom = createWheelGeometry(224, 24);
  const ringMid = (geom.innerRadius + geom.outerRadius) * 0.5;
  assert.equal(hitTestColorWheel(geom.center + ringMid, geom.center, geom), 'hue');
  assert.equal(wheelPointToHue(geom.center + ringMid, geom.center, geom), 0);

  assert.equal(wheelPointToHue(geom.center, geom.center + ringMid, geom), 90);

  assert.equal(hitTestColorWheel(geom.svLeft + 10, geom.svTop + 10, geom), 'sv');
  assert.deepEqual(svPointToSV(geom.svLeft, geom.svTop, geom), { s: 0, v: 100 });
  assert.deepEqual(svPointToSV(geom.svLeft + geom.svSize, geom.svTop, geom), { s: 100, v: 100 });
  assert.deepEqual(svPointToSV(geom.svLeft, geom.svTop + geom.svSize, geom), { s: 0, v: 0 });

  const { hueThumb, svThumb } = hsvToWheelPoints({ h: 180, s: 50, v: 50 }, geom);
  assert.ok(Math.abs(hueThumb.x - (geom.center - ringMid)) < 0.01);
  assert.ok(Math.abs(svThumb.x - (geom.svLeft + geom.svSize * 0.5)) < 0.01);
  assert.ok(Math.abs(svThumb.y - (geom.svTop + geom.svSize * 0.5)) < 0.01);

  assert.equal(hitTestColorWheel(2, 2, geom), null);
});

test('Used Color Memory deduplicates, moves reused color to front, and manages pins', () => {
  let recent: string[] = [];
  recent = pushColorMemory(recent, '#FF0000', 4);
  recent = pushColorMemory(recent, '#00FF00', 4);
  recent = pushColorMemory(recent, '#0000FF', 4);
  recent = pushColorMemory(recent, '#ff0000', 4);
  assert.deepEqual(recent, ['#ff0000', '#0000ff', '#00ff00']);

  recent = pushColorMemory(recent, '#111111', 4);
  recent = pushColorMemory(recent, '#222222', 4);
  assert.equal(recent.length, 4);
  assert.equal(recent[0], '#222222');

  let pinned = togglePinnedColor([], '#38BDF8');
  assert.deepEqual(pinned, ['#38bdf8']);
  pinned = togglePinnedColor(pinned, '#38bdf8');
  assert.deepEqual(pinned, []);
});

test('Multi-stop gradient interpolation & CSS builder handle endpoints and middle stops', () => {
  const stops = ['#000000', '#ff0000', '#ffffff'];
  assert.equal(interpolateGradientStops(stops, 0), '#000000');
  assert.equal(interpolateGradientStops(stops, 0.5), '#ff0000');
  assert.equal(interpolateGradientStops(stops, 1), '#ffffff');

  const midFirst = hexToRgb(interpolateGradientStops(stops, 0.25));
  assert.ok(midFirst.r >= 125 && midFirst.r <= 130 && midFirst.g === 0);

  assert.match(buildCssGradient(stops, 'along-stroke', 30), /linear-gradient\(90deg/);
  assert.match(buildCssGradient(stops, 'radial', 30), /radial-gradient\(circle/);
});

test('Tonal ramp, temperature shift, contrast ratio & canvas palette extraction', () => {
  const ramp = buildTonalRamp('#3b82f6', 9);
  assert.equal(ramp.length, 9);
  assert.equal(ramp[4], '#3b82f6');
  assert.ok(getContrastRatio('#ffffff', '#000000') > 20);
  assert.equal(describeColorTemperature(hexToHsv('#ef4444')), 'Cálido');
  assert.equal(describeColorTemperature(hexToHsv('#38bdf8')), 'Frío');
  assert.equal(describeColorTemperature(hexToHsv('#e5e5e5')), 'Neutro');

  const warmed = hexToHsv(shiftColorTemperature('#38bdf8', 0.8));
  const orig = hexToHsv('#38bdf8');
  assert.notEqual(warmed.h, orig.h);

  const buf = new Uint8ClampedArray(4 * 4 * 4);
  for (let i = 0; i < 16; i++) {
    const o = i * 4;
    if (i < 8) {
      buf[o] = 255; buf[o + 1] = 255; buf[o + 2] = 255; buf[o + 3] = 255;
    } else if (i < 13) {
      buf[o] = 239; buf[o + 1] = 68; buf[o + 2] = 68; buf[o + 3] = 255;
    } else {
      buf[o] = 59; buf[o + 1] = 130; buf[o + 2] = 246; buf[o + 3] = 255;
    }
  }
  const palette = extractPaletteFromImageData(buf, 4, 4, 4, '#ffffff');
  assert.equal(palette.length, 2);
  assert.equal(palette[0], '#ef4444');
  assert.equal(palette[1], '#3b82f6');
});

test('Animated color engine evaluates all 6 patterns over time with direction and dynamic pulse', () => {
  const patterns = [
    'flow',
    'pulse-wave',
    'chase-bands',
    'ping-pong',
    'rainbow-cycle',
    'neon-strobe',
  ] as const;

  for (const pattern of patterns) {
    const cfg = normalizeAnimatedColorConfig({
      stops: ['#ec4899', '#8b5cf6', '#22d3ee'],
      pattern,
      speed: 1.5,
      frequency: 2,
      direction: 1,
      blend: 'smooth',
      dynamicPulse: true,
    });
    const c0 = evaluateAnimatedColorAt(cfg, 0.25, 0.0);
    const c1 = evaluateAnimatedColorAt(cfg, 0.25, 0.22);
    assert.match(c0, /^#[0-9a-f]{6}$/);
    assert.match(c1, /^#[0-9a-f]{6}$/);
    assert.notEqual(c0, c1, `${pattern} should animate over time`);
  }

  // Crisp chase-bands strictly emits one of the configured stop colors
  const crispBands = normalizeAnimatedColorConfig({
    stops: ['#ff0000', '#00ff00', '#0000ff'],
    pattern: 'chase-bands',
    speed: 1,
    frequency: 1,
    direction: 1,
    blend: 'crisp',
  });
  const sampledBand = evaluateAnimatedColorAt(crispBands, 0.1, 0);
  assert.ok(['#ff0000', '#00ff00', '#0000ff'].includes(sampledBand));

  // Reverse direction flips phase movement
  const fwd = evaluateAnimatedColorAt({ ...crispBands, blend: 'smooth', pattern: 'flow', direction: 1 }, 0.3, 0.2);
  const rev = evaluateAnimatedColorAt({ ...crispBands, blend: 'smooth', pattern: 'flow', direction: -1 }, 0.3, 0.2);
  assert.notEqual(fwd, rev);

  // Dynamic pulse varies scale around 1 when enabled and returns 1 when disabled
  const sOff = computeAnimatedDynamicScale({ ...crispBands, dynamicPulse: false }, 0.4, 0.5);
  assert.equal(sOff, 1);
  const sA = computeAnimatedDynamicScale({ ...crispBands, dynamicPulse: true }, 0.1, 0.0);
  const sB = computeAnimatedDynamicScale({ ...crispBands, dynamicPulse: true }, 0.1, 0.25);
  assert.notEqual(sA, sB);

  const previewCss = buildAnimatedPreviewGradient(crispBands, 0.4, 6);
  assert.match(previewCss, /^linear-gradient\(90deg,/);
});

test('Simple Mode utilities restrict pro tools/tabs while keeping essential workflow intact', () => {
  assert.equal(isEssentialSimpleTool('pencil'), true);
  assert.equal(isEssentialSimpleTool('eraser'), true);
  assert.equal(isEssentialSimpleTool('fill'), true);
  assert.equal(isEssentialSimpleTool('bone-puppet'), false);
  assert.equal(isEssentialSimpleTool('node-view'), false);

  assert.equal(getFallbackToolForSimpleMode('bone-puppet'), 'pencil');
  assert.equal(getFallbackToolForSimpleMode('eraser'), 'eraser');

  assert.equal(isAllowedFloatingActionInMode('undo', true, false), true);
  assert.equal(isAllowedFloatingActionInMode('add-frame', true, false), true);
  assert.equal(isAllowedFloatingActionInMode('add-frame', true, true), false);
  assert.equal(isAllowedFloatingActionInMode('tool:bone-puppet', true, false), false);
  assert.equal(isAllowedFloatingActionInMode('tool:bone-puppet', false, false), true);

  assert.equal(SIMPLE_MODE_GEAR_TABS.has('herramientas'), true);
  assert.equal(SIMPLE_MODE_GEAR_TABS.has('animacion'), true);
  assert.equal(SIMPLE_MODE_GEAR_TABS.has('rigging'), false);
  assert.equal(SIMPLE_MODE_GEAR_TABS.has('efectos'), false);
  assert.equal(SIMPLE_MODE_GEAR_TABS.has('ia'), false);
});

