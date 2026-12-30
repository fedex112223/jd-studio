import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CREATOR_TOP_THEMES,
  DEFAULT_UI_GLASS_BLUR,
  DEFAULT_UI_GLASS_COLOR,
  UI_GLASS_MODES,
  UNLOCKABLE_THEME_IDS,
  getCreatorThemeMeta,
  getGlassModePreviewStyle,
  getHomeBackdropOrbs,
  isSignatureUiTheme,
  isUnlockableThemeId,
  isValidUiGlassMode,
} from './uiGlassTheme';

const NEW_25_THEME_IDS = [
  'simpsons-springfield',
  'spongebob-bikinibottom',
  'adventuretime-ooo',
  'gravityfalls-mystery',
  'rickmorty-portal',
  'ben10-omnitrix',
  'avatar-elements',
  'evangelion-eva01',
  'bleach-bankai',
  'myhero-plusultra',
  'jojo-bizarre',
  'hunter-nen',
  'deathnote-shinigami',
  'fma-alchemist',
  'mob-psycho100',
  'cowboy-bebop',
  'mario-mushroom',
  'sonic-greenhill',
  'pokemon-pokeball',
  'undertale-soul',
  'fnaf-fazbear',
  'stardew-valley',
  'halo-spartan',
  'doom-slayer',
  'portal-aperture',
] as const;

const BATCH_3_25_THEME_IDS = [
  'starwars-saber',
  'matrix-code',
  'backtothefuture-delorean',
  'jurassic-park',
  'ghostbusters-ectoplasm',
  'johnwick-continental',
  'lotr-onering',
  'tron-grid',
  'toy-story',
  'interstellar-gargantua',
  'breakingbad-crystal',
  'squidgame-arena',
  'mandalorian-beskar',
  'theboys-vought',
  'peakyblinders-garrison',
  'wednesday-nevermore',
  'fallout-vaulttec',
  'gta-vicecity',
  'rdr2-outlaw',
  'cuphead-inkwell',
  'kirby-dreamland',
  'resident-umbrella',
  'lastofus-fireflies',
  'pacman-arcade',
  'metroid-samus',
] as const;

test('UNLOCKABLE_THEME_IDS has 71 unique entries including both 25-theme expansions', () => {
  assert.equal(UNLOCKABLE_THEME_IDS.length, 71);
  const uniqueIds = new Set(UNLOCKABLE_THEME_IDS);
  assert.equal(uniqueIds.size, 71);

  for (const id of [...NEW_25_THEME_IDS, ...BATCH_3_25_THEME_IDS]) {
    assert.equal(isUnlockableThemeId(id), true, `${id} should be unlockable`);
    assert.equal(isValidUiGlassMode(id), true, `${id} should be valid UI glass mode`);
    assert.equal(isSignatureUiTheme(id), true, `${id} should be signature theme`);
  }

  assert.equal(UI_GLASS_MODES.length, 86);
  assert.equal(isValidUiGlassMode('frutiger-aero'), true, 'frutiger-aero should be valid UI glass mode');
  assert.equal(isSignatureUiTheme('frutiger-aero'), true, 'frutiger-aero should be signature theme');
  assert.equal(isUnlockableThemeId('frutiger-aero'), false, 'frutiger-aero must be free and public');
  assert.equal(isValidUiGlassMode('win7-aero'), true, 'win7-aero should be valid UI glass mode');
  assert.equal(isSignatureUiTheme('win7-aero'), true, 'win7-aero should be signature theme');
  assert.equal(isUnlockableThemeId('win7-aero'), false, 'win7-aero must be free and public');
  assert.equal(isValidUiGlassMode('aqua-gloss-nature'), true, 'aqua-gloss-nature should be valid UI glass mode');
  assert.equal(isSignatureUiTheme('aqua-gloss-nature'), true, 'aqua-gloss-nature should be signature theme');
  assert.equal(isUnlockableThemeId('aqua-gloss-nature'), false, 'aqua-gloss-nature must be free and public');
  assert.equal(isValidUiGlassMode('vampyre-darth'), true, 'vampyre-darth should be valid UI glass mode');
  assert.equal(isSignatureUiTheme('vampyre-darth'), true, 'vampyre-darth should be signature theme');
  assert.equal(isUnlockableThemeId('vampyre-darth'), false, 'vampyre-darth must be free and public');
  assert.equal(isValidUiGlassMode('cinema'), true, 'cinema should be valid UI glass mode');
  assert.equal(isSignatureUiTheme('cinema'), true, 'cinema should be signature theme');
  assert.equal(isUnlockableThemeId('cinema'), false, 'cinema must be free and public');
});

test('CREATOR_TOP_THEMES matches UNLOCKABLE_THEME_IDS 1:1 with valid codes, colors and metadata', () => {
  assert.equal(CREATOR_TOP_THEMES.length, UNLOCKABLE_THEME_IDS.length);

  const ids = CREATOR_TOP_THEMES.map((t) => t.id);
  assert.deepEqual(ids, [...UNLOCKABLE_THEME_IDS]);

  const seenCodes = new Set<string>();
  for (const theme of CREATOR_TOP_THEMES) {
    assert.equal(theme.unlockable, true);
    assert.ok(theme.label.trim().length > 0, `${theme.id} needs label`);
    assert.ok(theme.shortLabel.trim().length > 0, `${theme.id} needs shortLabel`);
    assert.ok(theme.franchise.trim().length > 0, `${theme.id} needs franchise`);
    assert.ok(theme.description.trim().length > 10, `${theme.id} needs rich description`);
    assert.match(theme.accentHex, /^#[0-9a-f]{6}$/i, `${theme.id} invalid accentHex`);
    assert.match(theme.secondaryHex, /^#[0-9a-f]{6}$/i, `${theme.id} invalid secondaryHex`);
    assert.match(theme.suggestedCode, /^[A-Z0-9_-]{3,40}$/, `${theme.id} invalid suggestedCode`);
    assert.equal(seenCodes.has(theme.suggestedCode), false, `duplicate suggestedCode ${theme.suggestedCode}`);
    seenCodes.add(theme.suggestedCode);
    assert.equal(getCreatorThemeMeta(theme.id)?.id, theme.id);
  }

  assert.equal(getCreatorThemeMeta('simpsons-springfield')?.franchise, 'Los Simpsons');
  assert.equal(getCreatorThemeMeta('spongebob-bikinibottom')?.franchise, 'Bob Esponja');
  assert.equal(getCreatorThemeMeta('starwars-saber')?.category, 'Película');
  assert.equal(getCreatorThemeMeta('breakingbad-crystal')?.category, 'Serie');
  assert.equal(getCreatorThemeMeta('gta-vicecity')?.category, 'Videojuego');
  assert.equal(CREATOR_TOP_THEMES.filter((t) => t.isNew).length, 25);
});

test('every UI glass mode computes valid preview styles and home backdrop orbs', () => {
  for (const mode of UI_GLASS_MODES) {
    const preview = getGlassModePreviewStyle(mode.id, DEFAULT_UI_GLASS_COLOR, DEFAULT_UI_GLASS_BLUR);
    assert.ok(preview.backgroundColor || preview.backgroundImage, `${mode.id} preview missing background`);
    assert.ok(preview.borderColor, `${mode.id} preview missing borderColor`);

    const orbs = getHomeBackdropOrbs(mode.id);
    assert.match(orbs.topLeft, /^radial-gradient\(/, `${mode.id} invalid topLeft orb`);
    assert.match(orbs.midRight, /^radial-gradient\(/, `${mode.id} invalid midRight orb`);
    assert.match(orbs.bottomLeft, /^radial-gradient\(/, `${mode.id} invalid bottomLeft orb`);
  }
});

test('Firestore rules, blueprint, ambient overlay, ornaments, and CSS are 100% synced with all 71 unlockable themes', () => {
  const root = process.cwd();
  const blueprint = JSON.parse(fs.readFileSync(path.join(root, 'firebase-blueprint.json'), 'utf8'));
  const draftRules = fs.readFileSync(path.join(root, 'DRAFT_firestore.rules'), 'utf8');
  const rules = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');
  const overlay = fs.readFileSync(path.join(root, 'src/components/SeasonalThemeOverlay.tsx'), 'utf8');
  const ornaments = fs.readFileSync(path.join(root, 'src/components/ThemeMiscellaneousOrnaments.tsx'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'src/index.css'), 'utf8');

  const expectedIds = [...UNLOCKABLE_THEME_IDS];

  assert.deepEqual(blueprint.entities.ThemeToken.properties.themeId.enum, expectedIds);
  assert.deepEqual(blueprint.entities.ClaimableCode.properties.themeId.enum, expectedIds);
  assert.deepEqual(blueprint.entities.UserUnlockedTheme.properties.themeId.enum, expectedIds);

  for (const id of expectedIds) {
    assert.ok(draftRules.includes(`'${id}'`), `DRAFT_firestore.rules missing ${id}`);
    assert.ok(rules.includes(`'${id}'`), `firestore.rules missing ${id}`);
    assert.ok(
      css.includes(`[data-ui-glass="${id}"]`) || css.includes(`[data-ui-glass='${id}']`),
      `src/index.css missing [data-ui-glass="${id}"]`
    );
    if (id !== 'custom-image') {
      assert.ok(overlay.includes(`'${id}'`), `SeasonalThemeOverlay.tsx missing ${id}`);
    }
  }

  for (const id of BATCH_3_25_THEME_IDS) {
    assert.ok(ornaments.includes(`case '${id}'`), `ThemeMiscellaneousOrnaments.tsx missing case '${id}'`);
  }
});
