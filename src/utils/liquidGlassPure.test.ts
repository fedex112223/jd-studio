import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCapsuleLensNormalBmpDataUrl,
  buildFrostedLiquidCssVars,
  buildLiquidAxisNormalDataUrl,
  buildLiquidEdgeDisplacementDataUrl,
  computeAquaticBeadTiming,
  computeFrostedLiquidTokens,
  computeLiquidGlassOptics,
  normalizeLiquidBlurPx,
} from './liquidGlassPure';

test('normalizeLiquidBlurPx clamps blur between 0 and 48', () => {
  assert.equal(normalizeLiquidBlurPx(-10), 0);
  assert.equal(normalizeLiquidBlurPx(18.6), 19);
  assert.equal(normalizeLiquidBlurPx(120), 48);
  assert.equal(normalizeLiquidBlurPx(Number.NaN), 24);
});

test('computeLiquidGlassOptics scales blur, refraction, chroma dispersion, and goo smoothly', () => {
  const low = computeLiquidGlassOptics(4);
  const high = computeLiquidGlassOptics(40);

  assert.equal(low.blurPx, 4);
  assert.equal(high.blurPx, 40);
  assert.ok(high.refractScale > low.refractScale);
  assert.ok(high.saturationPct > low.saturationPct);
  assert.ok(high.chromaSpreadPx > low.chromaSpreadPx);
  assert.ok(high.chromaOpacity > low.chromaOpacity);
  assert.ok(high.gooStdDev > low.gooStdDev);
  assert.ok(high.centerFillAlpha > low.centerFillAlpha);
});

test('computeFrostedLiquidTokens preserves dark contrast readability for bright user tints', () => {
  const neutral = computeFrostedLiquidTokens('#18181c', 24);
  const brightWhite = computeFrostedLiquidTokens('#ffffff', 24);

  assert.match(neutral.bg, /^rgba\(/);
  assert.match(brightWhite.bg, /^rgba\(/);
  const match = brightWhite.bg.match(/^rgba\((\d+),\s*(\d+),\s*(\d+),/);
  assert.ok(match);
  // Clamped dark enough so luminous white Apple Liquid Glass text stays high-contrast
  assert.ok(Number(match[1]) < 120);
});

test('buildFrostedLiquidCssVars emits blur-responsive CSS vars for frosted theme', () => {
  const lowVars = buildFrostedLiquidCssVars('#18181c', 6);
  const highVars = buildFrostedLiquidCssVars('#18181c', 38);

  assert.equal(lowVars['--glass-blur-px'], '6px');
  assert.equal(highVars['--glass-blur-px'], '38px');
  assert.match(lowVars['--glass-blur'], /blur\(6px\)/);
  assert.match(highVars['--glass-blur'], /blur\(38px\)/);
  assert.notEqual(lowVars['--liquid-refract-scale'], highVars['--liquid-refract-scale']);
  assert.notEqual(lowVars['--liquid-chroma-spread'], highVars['--liquid-chroma-spread']);
});

test('buildLiquidEdgeDisplacementDataUrl returns valid encoded squircle lens SVG with neutral interior', () => {
  const url = buildLiquidEdgeDisplacementDataUrl(240, 96, 28);
  assert.ok(url.startsWith('data:image/svg+xml;utf8,'));
  const decoded = decodeURIComponent(url.slice('data:image/svg+xml;utf8,'.length));
  assert.ok(decoded.includes('width="240"'));
  assert.ok(decoded.includes('height="96"'));
  assert.ok(decoded.includes('#808080'));
  assert.ok(decoded.includes('id="lx"') && decoded.includes('id="ly"'));
});

test('computeAquaticBeadTiming staggers delays outward on open and inward on close', () => {
  const open0 = computeAquaticBeadTiming(0, 4, true, 'left');
  const open3 = computeAquaticBeadTiming(3, 4, true, 'left');
  const close0 = computeAquaticBeadTiming(0, 4, false, 'left');
  const close3 = computeAquaticBeadTiming(3, 4, false, 'left');

  assert.equal(open0.collapseTranslateX, 0);
  assert.equal(open0.collapseScale, 1);
  assert.ok(open3.transitionDelayMs > open0.transitionDelayMs);
  assert.ok(close0.transitionDelayMs > close3.transitionDelayMs);
  assert.ok(close3.collapseTranslateX > close0.collapseTranslateX);
  assert.ok(close3.collapseScale < 1);
});

test('buildLiquidAxisNormalDataUrl outputs pure single-channel X and Y gradient SVG data URLs', () => {
  const xUrl = buildLiquidAxisNormalDataUrl('x', 240, 96, 48);
  const yUrl = buildLiquidAxisNormalDataUrl('y', 240, 96, 48);
  assert.ok(xUrl.startsWith('data:image/svg+xml;utf8,'));
  assert.ok(yUrl.startsWith('data:image/svg+xml;utf8,'));
  const xSvg = decodeURIComponent(xUrl.slice('data:image/svg+xml;utf8,'.length));
  const ySvg = decodeURIComponent(yUrl.slice('data:image/svg+xml;utf8,'.length));
  assert.ok(xSvg.includes('id="gx"') && xSvg.includes('#ff0000') && xSvg.includes('#800000'));
  assert.ok(ySvg.includes('id="gy"') && ySvg.includes('#00ff00') && ySvg.includes('#008000'));
  const tokens = computeFrostedLiquidTokens('#18181c', 24);
  assert.ok(tokens.border.endsWith(', 0.14)'));
});

test('buildCapsuleLensNormalBmpDataUrl encodes valid 24-bit BMP SDF normal maps with flat center and curved edges', () => {
  const capsuleUrl = buildCapsuleLensNormalBmpDataUrl(180, 64, 0.42);
  const orbUrl = buildCapsuleLensNormalBmpDataUrl(96, 96, 0.5);

  for (const [url, expectedW, expectedH] of [
    [capsuleUrl, 180, 64],
    [orbUrl, 96, 96],
  ] as const) {
    assert.ok(url.startsWith('data:image/bmp;base64,'));
    const raw = Buffer.from(url.slice('data:image/bmp;base64,'.length), 'base64');
    assert.equal(raw[0], 0x42); // 'B'
    assert.equal(raw[1], 0x4d); // 'M'
    const fileSize = raw.readUInt32LE(2);
    assert.equal(fileSize, raw.length);
    const width = raw.readInt32LE(18);
    const height = raw.readInt32LE(22);
    const bpp = raw.readUInt16LE(28);
    assert.equal(width, expectedW);
    assert.equal(height, expectedH);
    assert.equal(bpp, 24);

    const rowStride = Math.ceil((expectedW * 3) / 4) * 4;
    const readRgb = (x: number, yFromTop: number) => {
      const yBmp = expectedH - 1 - yFromTop;
      const idx = 54 + yBmp * rowStride + x * 3;
      return { r: raw[idx + 2], g: raw[idx + 1], b: raw[idx] };
    };

    const center = readRgb(Math.floor(expectedW / 2), Math.floor(expectedH / 2));
    assert.equal(center.r, 128);
    assert.equal(center.g, 128);
    assert.equal(center.b, 128);

    // Left lip should push R above neutral 128; right lip below 128
    const leftLip = readRgb(1, Math.floor(expectedH / 2));
    const rightLip = readRgb(expectedW - 2, Math.floor(expectedH / 2));
    assert.ok(leftLip.r > 180, `expected leftLip.r > 180, got ${leftLip.r}`);
    assert.ok(rightLip.r < 76, `expected rightLip.r < 76, got ${rightLip.r}`);

    // Top lip should push G above neutral 128; bottom lip below 128
    const topLip = readRgb(Math.floor(expectedW / 2), 1);
    const bottomLip = readRgb(Math.floor(expectedW / 2), expectedH - 2);
    assert.ok(topLip.g > 180, `expected topLip.g > 180, got ${topLip.g}`);
    assert.ok(bottomLip.g < 76, `expected bottomLip.g < 76, got ${bottomLip.g}`);
  }
});

