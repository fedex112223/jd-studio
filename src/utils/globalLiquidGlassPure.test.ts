import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GLOBAL_BACKDROP_FRAGMENT_SHADER,
  GLOBAL_LIQUID_FRAGMENT_SHADER,
  GLOBAL_LIQUID_MAX_RECTS,
  GLOBAL_LIQUID_VERTEX_SHADER,
  SINGLE_LIQUID_ELEMENT_FRAGMENT_SHADER,
  classifyLiquidElementKind,
  packGlobalLiquidUniforms,
  rectIntersectsViewport,
} from './globalLiquidGlassPure';

test('classifyLiquidElementKind maps orbs, capsules, cards, and active states properly', () => {
  const orb = classifyLiquidElementKind({
    width: 40,
    height: 40,
    isContainer: false,
    isOrbClass: false,
    isWhiteActive: false,
    isSkyActive: false,
    isBar: false,
  });
  assert.equal(orb.kind, 2);
  assert.equal(orb.radius, 20);

  const pill = classifyLiquidElementKind({
    width: 160,
    height: 40,
    isContainer: false,
    isOrbClass: false,
    isWhiteActive: false,
    isSkyActive: false,
    isBar: false,
  });
  assert.equal(pill.kind, 1);
  assert.equal(pill.radius, 20);

  const card = classifyLiquidElementKind({
    width: 320,
    height: 180,
    isContainer: true,
    isOrbClass: false,
    isWhiteActive: false,
    isSkyActive: false,
    isBar: false,
  });
  assert.equal(card.kind, 0);
  assert.equal(card.radius, 28);

  const whiteActive = classifyLiquidElementKind({
    width: 120,
    height: 36,
    isContainer: false,
    isOrbClass: false,
    isWhiteActive: true,
    isSkyActive: false,
    isBar: false,
  });
  assert.equal(whiteActive.kind, 3);

  const skyActive = classifyLiquidElementKind({
    width: 44,
    height: 44,
    isContainer: false,
    isOrbClass: true,
    isWhiteActive: false,
    isSkyActive: true,
    isBar: false,
  });
  assert.equal(skyActive.kind, 4);
});

test('rectIntersectsViewport filters offscreen and tiny boxes cleanly', () => {
  assert.equal(rectIntersectsViewport(10, 10, 100, 40, 1440, 900), true);
  assert.equal(rectIntersectsViewport(2000, 10, 100, 40, 1440, 900), false);
  assert.equal(rectIntersectsViewport(10, 10, 4, 4, 1440, 900), false);
});

test('packGlobalLiquidUniforms sorts back-to-front by depth and selects smallest hovered child', () => {
  const payload = packGlobalLiquidUniforms(
    [
      { x: 100, y: 100, w: 400, h: 200, radius: 28, kind: 0, depth: 0, glow: 0.2 },
      { x: 150, y: 140, w: 100, h: 40, radius: 20, kind: 1, depth: 1, glow: 0.4 },
    ],
    1.0,
    180,
    155,
    true
  );
  assert.equal(payload.count, 2);
  assert.equal(payload.hoverIdx, 1); // smaller button nested inside larger card
  assert.equal(payload.meta[1], 0); // depth 0 card first
  assert.equal(payload.meta[5], 1); // depth 1 button second
  assert.equal(payload.rects.length, GLOBAL_LIQUID_MAX_RECTS * 4);
});

test('packGlobalLiquidUniforms supports frontToBack order for early-out shader compositing', () => {
  const payload = packGlobalLiquidUniforms(
    [
      { x: 100, y: 100, w: 400, h: 200, radius: 28, kind: 0, depth: 0, glow: 0.2 },
      { x: 150, y: 140, w: 100, h: 40, radius: 20, kind: 1, depth: 1, glow: 0.4 },
    ],
    1.0,
    180,
    155,
    true,
    GLOBAL_LIQUID_MAX_RECTS,
    true
  );
  assert.equal(payload.meta[1], 1); // depth 1 button FIRST
  assert.equal(payload.meta[5], 0); // depth 0 card second
  assert.equal(payload.hoverIdx, 0);
});

test('Global GLSL shaders declare required uniforms and limits', () => {
  assert.match(GLOBAL_LIQUID_VERTEX_SHADER, /attribute vec2 aPos/);
  assert.match(GLOBAL_BACKDROP_FRAGMENT_SHADER, /shadeCeramicSphere/);
  assert.match(GLOBAL_LIQUID_FRAGMENT_SHADER, /uniform sampler2D uBgTex/);
  assert.match(GLOBAL_LIQUID_FRAGMENT_SHADER, /uniform vec4 uRects\[MAX_RECTS\]/);
  assert.match(GLOBAL_LIQUID_FRAGMENT_SHADER, /uniform vec4 uMeta\[MAX_RECTS\]/);
  assert.match(GLOBAL_LIQUID_FRAGMENT_SHADER, /uniform float uTransparentBg/);
  assert.match(GLOBAL_LIQUID_FRAGMENT_SHADER, /uniform vec3 uTintColor/);
  assert.match(GLOBAL_LIQUID_FRAGMENT_SHADER, /uniform float uTintStrength/);
  assert.match(GLOBAL_LIQUID_FRAGMENT_SHADER, /uniform int uHoverIdx/);
});

test('resolveLiquidTintUniform keeps sapphire default and parses custom hex colors', async () => {
  const { resolveLiquidTintUniform } = await import('./globalLiquidGlassPure');
  const def = resolveLiquidTintUniform('#18181c');
  assert.equal(def.strength, 0);
  const cyan = resolveLiquidTintUniform('#06b6d4');
  assert.ok(cyan.strength > 0.5);
  assert.ok(cyan.rgb[2] > cyan.rgb[0]);
});

test('SINGLE_LIQUID_ELEMENT_FRAGMENT_SHADER declares required per-element refraction uniforms', () => {
  assert.match(SINGLE_LIQUID_ELEMENT_FRAGMENT_SHADER, /uniform vec2 uVpSize/);
  assert.match(SINGLE_LIQUID_ELEMENT_FRAGMENT_SHADER, /uniform vec2 uElSize/);
  assert.match(SINGLE_LIQUID_ELEMENT_FRAGMENT_SHADER, /uniform vec2 uElOrigin/);
  assert.match(SINGLE_LIQUID_ELEMENT_FRAGMENT_SHADER, /uniform vec2 uScreenRes/);
  assert.match(SINGLE_LIQUID_ELEMENT_FRAGMENT_SHADER, /uniform float uRadius/);
  assert.match(SINGLE_LIQUID_ELEMENT_FRAGMENT_SHADER, /uniform float uKind/);
  assert.match(SINGLE_LIQUID_ELEMENT_FRAGMENT_SHADER, /uniform sampler2D uBgTex/);
  assert.match(SINGLE_LIQUID_ELEMENT_FRAGMENT_SHADER, /sampleRefractedChromaCss/);
  assert.match(SINGLE_LIQUID_ELEMENT_FRAGMENT_SHADER, /evalElementBellyGlow/);
});

test('AQUA_GLOSS_NATURE shaders declare 3D dew spheres, Snell chromatic refraction, macro-lens optics, and caustic belly glow', async () => {
  const {
    AQUA_GLOSS_NATURE_BACKDROP_FRAGMENT_SHADER,
    AQUA_GLOSS_NATURE_ELEMENT_FRAGMENT_SHADER,
  } = await import('./globalLiquidGlassPure');
  assert.match(AQUA_GLOSS_NATURE_BACKDROP_FRAGMENT_SHADER, /uniform vec2 uRes/);
  assert.match(AQUA_GLOSS_NATURE_BACKDROP_FRAGMENT_SHADER, /addBokeh/);
  assert.match(AQUA_GLOSS_NATURE_BACKDROP_FRAGMENT_SHADER, /shadeBotanicalSphere/);
  assert.match(AQUA_GLOSS_NATURE_ELEMENT_FRAGMENT_SHADER, /uniform float uVariant/);
  assert.match(AQUA_GLOSS_NATURE_ELEMENT_FRAGMENT_SHADER, /uniform sampler2D uBgTex/);
  assert.match(AQUA_GLOSS_NATURE_ELEMENT_FRAGMENT_SHADER, /uniform vec2 uElSize/);
  assert.match(AQUA_GLOSS_NATURE_ELEMENT_FRAGMENT_SHADER, /uniform vec2 uElOrigin/);
  assert.match(AQUA_GLOSS_NATURE_ELEMENT_FRAGMENT_SHADER, /uniform vec2 uScreenRes/);
  assert.match(AQUA_GLOSS_NATURE_ELEMENT_FRAGMENT_SHADER, /sampleRefractedChromaCss/);
  assert.match(AQUA_GLOSS_NATURE_ELEMENT_FRAGMENT_SHADER, /evalNatureBellyGlow/);
  assert.match(AQUA_GLOSS_NATURE_ELEMENT_FRAGMENT_SHADER, /lensOffset/);
  assert.match(AQUA_GLOSS_NATURE_ELEMENT_FRAGMENT_SHADER, /lensHighlight/);
  assert.match(AQUA_GLOSS_NATURE_ELEMENT_FRAGMENT_SHADER, /rimHair/);
  assert.match(AQUA_GLOSS_NATURE_ELEMENT_FRAGMENT_SHADER, /outerRim/);
  assert.match(AQUA_GLOSS_NATURE_ELEMENT_FRAGMENT_SHADER, /innerBevel/);
  assert.match(AQUA_GLOSS_NATURE_ELEMENT_FRAGMENT_SHADER, /gelSpotTL/);
});
