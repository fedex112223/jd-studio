import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LIQUID_GLASS_FRAGMENT_SHADER,
  LIQUID_GLASS_VERTEX_SHADER,
  computeLiquidCapsuleLayout,
  computeWebGlTargetDpr,
  detectSoftwareWebGlRenderer,
  stepLiquidScalarSpring,
  stepLiquidSpring2D,
} from './liquidGlassShaderPure';

test('detectSoftwareWebGlRenderer identifies software rasterizers cleanly', () => {
  assert.equal(detectSoftwareWebGlRenderer('Google SwiftShader'), true);
  assert.equal(detectSoftwareWebGlRenderer('llvmpipe (LLVM 15.0.7)'), true);
  assert.equal(detectSoftwareWebGlRenderer('Apple GPU'), false);
  assert.equal(detectSoftwareWebGlRenderer('ANGLE (NVIDIA GeForce RTX)'), false);
  assert.equal(detectSoftwareWebGlRenderer(null), false);
});

test('computeWebGlTargetDpr clamps hardware DPR to 1.5 and forces 1.0 on software GL', () => {
  assert.equal(computeWebGlTargetDpr(3, true), 1.0);
  assert.equal(computeWebGlTargetDpr(2.5, false), 1.5);
  assert.equal(computeWebGlTargetDpr(1.25, false), 1.25);
  assert.equal(computeWebGlTargetDpr(Number.NaN, false), 1.0);
});

test('spring helpers converge smoothly toward target without NaN', () => {
  let p = { x: 0.5, y: 0.5, vx: 0, vy: 0 };
  for (let i = 0; i < 120; i++) {
    p = stepLiquidSpring2D(p, 0.8, 0.25, 0.016);
  }
  assert.ok(Math.abs(p.x - 0.8) < 0.01);
  assert.ok(Math.abs(p.y - 0.25) < 0.01);

  let s = { v: 0, vel: 0 };
  for (let i = 0; i < 120; i++) {
    s = stepLiquidScalarSpring(s, 1, 0.016);
  }
  assert.ok(Math.abs(s.v - 1) < 0.01);
});

test('computeLiquidCapsuleLayout nests stop orb cleanly inside capsule and separates bottom aquatic orbs', () => {
  for (const [w, h, compact] of [
    [380, 196, false],
    [300, 168, true],
    [420, 220, false],
  ] as const) {
    const layout = computeLiquidCapsuleLayout(w, h, compact);
    const capRight = layout.capsuleCenterX + layout.capsuleHalfLen + layout.capsuleRadius;
    const capLeft = layout.capsuleCenterX - layout.capsuleHalfLen - layout.capsuleRadius;

    assert.ok(layout.stopOrbCenterX + layout.stopOrbRadius < capRight);
    assert.ok(layout.stopOrbCenterX - layout.stopOrbRadius > layout.readoutCenterX);
    assert.ok(layout.micCenterX - layout.stopOrbRadius * 0.4 > capLeft);
    assert.ok(layout.aquaSpacing > layout.aquaRadius * 2);
    assert.ok(layout.aquaCenterY + layout.aquaRadius < h);
  }
});

test('GLSL shaders declare all expected Liquid Glass uniforms', () => {
  assert.ok(LIQUID_GLASS_VERTEX_SHADER.includes('attribute vec2 aPos'));
  for (const uniform of [
    'uRes',
    'uTime',
    'uBlurPx',
    'uPointer',
    'uPointerActive',
    'uExpand',
    'uGlow',
    'uSelectedOrb',
    'uCapsule',
    'uStopOrb',
    'uAqua',
  ]) {
    assert.ok(LIQUID_GLASS_FRAGMENT_SHADER.includes(uniform), `missing uniform ${uniform}`);
  }
  assert.ok(LIQUID_GLASS_FRAGMENT_SHADER.includes('smin'));
  assert.ok(LIQUID_GLASS_FRAGMENT_SHADER.includes('sdLiquidCapsule'));
});
