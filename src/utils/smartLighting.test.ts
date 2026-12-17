import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeHeightfieldShadowMap,
  createDefaultSmartLightSettings,
  PreparedLight,
  sampleBilinearFloat,
  shadeLitPixel,
} from './smartLightingPure';

test('computeHeightfieldShadowMap casts shadow behind elevated ridge', () => {
  const sw = 24;
  const sh = 24;
  const heightNorm = new Float32Array(sw * sh);
  const opaque = new Uint8Array(sw * sh);
  opaque.fill(1);
  heightNorm.fill(0.1);
  // Create a tall vertical wall/ridge at x = 10..11
  for (let y = 4; y < 20; y++) {
    heightNorm[y * sw + 10] = 0.95;
    heightNorm[y * sw + 11] = 0.95;
  }

  // Light is on the left at x=2, y=12, low elevation z=0.45 -> right side of ridge (x=14) is occluded
  const occ = computeHeightfieldShadowMap(heightNorm, opaque, sw, sh, 2, 12, 0.45);
  const litSide = occ[12 * sw + 6];
  const shadowSide = occ[12 * sw + 14];
  assert.ok(litSide > 0.85, `expected lit side > 0.85, got ${litSide}`);
  assert.ok(shadowSide < litSide - 0.15, `expected shadow side darker than lit side (${shadowSide} vs ${litSide})`);
});

test('sampleBilinearFloat smoothly interpolates values between grid centers', () => {
  const g = new Float32Array([0, 10, 0, 10]);
  const mid = sampleBilinearFloat(g, 2, 2, 0.5, 0.5);
  assert.equal(mid, 5);
});

test('shadeLitPixel produces brighter lit faces and preserves outlines across modes', () => {
  const settings = createDefaultSmartLightSettings();
  const light: PreparedLight = {
    x: 100,
    y: 50,
    z: 90,
    invReach: 1 / 300,
    lr: 1,
    lg: 0.92,
    lb: 0.72,
    intensity: 1.2,
    hardness: 0.55,
    occGrid: null,
  };

  const basePixel = {
    r: 200,
    g: 100,
    b: 80,
    shadowR: 70,
    shadowG: 35,
    shadowB: 50,
    px: 50,
    py: 50,
    outlineProtect: 0,
  };

  // Surface facing the light (nx > 0) vs facing away (nx < 0)
  const lit = shadeLitPixel({ ...basePixel, nx: 0.8, ny: 0, nz: 0.6 }, [light], 'soft', 0.8, settings);
  const away = shadeLitPixel({ ...basePixel, nx: -0.9, ny: 0, nz: 0.25 }, [light], 'soft', 0.8, settings);
  assert.ok(lit[0] > away[0] + 40, `expected lit red (${lit[0]}) >> shaded (${away[0]})`);

  // Cinematic mode produces crisp rim contrast on silhouette edges facing light
  const cineEdge = shadeLitPixel({ ...basePixel, nx: 0.94, ny: 0, nz: 0.34 }, [light], 'cinematic', 0.88, {
    ...settings,
    rimStrength: 1.2,
  });
  assert.ok(cineEdge[0] > basePixel.r);

  // Outline protection preserves black ink lines
  const ink = shadeLitPixel(
    { ...basePixel, r: 12, g: 12, b: 14, nx: 0.8, ny: 0, nz: 0.6, outlineProtect: 0.95 },
    [light],
    'soft',
    0.8,
    settings
  );
  assert.ok(ink[0] < 35 && ink[1] < 35 && ink[2] < 35);
});
