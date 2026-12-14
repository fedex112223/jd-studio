import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AMBIENT_THEME_PRESETS,
  BATCH_3_25_THEME_IDS,
  NEW_25_UNLOCKABLE_THEME_IDS,
  getAmbientThemePreset,
  getThemeParticleShapes,
} from './themeAmbientEffects';
import type { UiGlassMode } from './uiGlassTheme';

test('NEW_25_UNLOCKABLE_THEME_IDS and BATCH_3_25_THEME_IDS each have 25 unique theme ids', () => {
  assert.equal(NEW_25_UNLOCKABLE_THEME_IDS.length, 25);
  assert.equal(new Set(NEW_25_UNLOCKABLE_THEME_IDS).size, 25);
  assert.equal(BATCH_3_25_THEME_IDS.length, 25);
  assert.equal(new Set(BATCH_3_25_THEME_IDS).size, 25);
});

test('every one of the 50 expansion unlockable themes has a complete rich ambient preset', () => {
  for (const id of [...NEW_25_UNLOCKABLE_THEME_IDS, ...BATCH_3_25_THEME_IDS]) {
    const preset = getAmbientThemePreset(id);
    assert.ok(preset, `Missing ambient preset for ${id}`);
    assert.equal(preset, AMBIENT_THEME_PRESETS[id]);
    assert.ok(preset.colors.length >= 3, `${id} should have at least 3 particle colors`);
    assert.ok(
      preset.shapes && preset.shapes.length >= 3,
      `${id} should define at least 3 distinct particle shapes`
    );
    assert.ok(preset.rimGradient, `${id} should have a top rimGradient`);
    assert.ok(preset.bottomRimGradient, `${id} should have a bottomRimGradient`);
    assert.ok(preset.burstKind, `${id} should define a bespoke burstKind`);
    assert.ok(
      preset.burstColors && preset.burstColors.length >= 2,
      `${id} should define burstColors`
    );
    assert.ok(
      typeof preset.burstIntervalFrames === 'number' && preset.burstIntervalFrames > 0,
      `${id} should have positive burstIntervalFrames`
    );

    const shapes = getThemeParticleShapes(preset);
    assert.deepEqual(shapes, preset.shapes);
  }
});

test('getAmbientThemePreset returns undefined for base/custom modes and getThemeParticleShapes falls back to single shape', () => {
  assert.equal(getAmbientThemePreset('frosted'), undefined);
  assert.equal(getAmbientThemePreset('custom-creator-abc' as UiGlassMode), undefined);

  const zelda = getAmbientThemePreset('zelda-hyrule');
  assert.ok(zelda);
  assert.deepEqual(getThemeParticleShapes(zelda), ['diamond']);
});
