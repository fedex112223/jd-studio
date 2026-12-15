import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BASE_TEXT_FONTS,
  CREATOR_UNLOCKABLE_FONTS,
  UNLOCKABLE_FONT_CATEGORIES,
  UNLOCKABLE_FONT_IDS,
  buildCanvasFontDeclaration,
  getGoogleFontsStylesheetUrls,
  getStudioFontCssFamily,
  getStudioFontLabel,
  getUnlockableFontMeta,
  isUnlockableFontId,
  isValidStudioTextFontId,
} from './unlockableFonts';
import {
  formatTokenRewardSummary,
  isValidTokenCode,
  normalizeTokenCode,
  resolveTokenTarget,
} from './tokenRewardPure';
import {
  DEFAULT_UI_FONT_CSS,
  UI_FONT_STORAGE_KEY,
  getUiFontLabel,
  isValidUiFontChoiceId,
  resolveUiFontCssFamily,
} from './uiFont';

test('UNLOCKABLE_FONT_IDS has 80 unique fonts across 8 categories (10 each)', () => {
  assert.equal(UNLOCKABLE_FONT_IDS.length, 80);
  assert.equal(new Set(UNLOCKABLE_FONT_IDS).size, 80);
  assert.equal(CREATOR_UNLOCKABLE_FONTS.length, 80);
  assert.deepEqual(
    CREATOR_UNLOCKABLE_FONTS.map((f) => f.id),
    [...UNLOCKABLE_FONT_IDS]
  );

  assert.equal(UNLOCKABLE_FONT_CATEGORIES.length, 8);
  for (const cat of UNLOCKABLE_FONT_CATEGORIES) {
    const count = CREATOR_UNLOCKABLE_FONTS.filter((f) => f.category === cat).length;
    assert.equal(count, 10, `Category "${cat}" should have 10 fonts, got ${count}`);
  }
});

test('all 80 unlockable fonts and 4 base fonts have valid metadata and canvas CSS declarations', () => {
  const seenCodes = new Set<string>();
  const seenCss = new Set<string>();

  for (const base of BASE_TEXT_FONTS) {
    assert.equal(isUnlockableFontId(base.id), false);
    assert.equal(isValidStudioTextFontId(base.id), true);
    assert.ok(getStudioFontLabel(base.id).length > 0);
    assert.ok(getStudioFontCssFamily(base.id).includes(base.fallbackStack));
  }

  for (const font of CREATOR_UNLOCKABLE_FONTS) {
    assert.equal(isUnlockableFontId(font.id), true);
    assert.equal(isValidStudioTextFontId(font.id), true);
    assert.ok(font.label.trim().length > 2, `${font.id} missing label`);
    assert.ok(font.cssFamily.trim().length > 1, `${font.id} missing cssFamily`);
    assert.ok(font.googleFamily.trim().length > 1, `${font.id} missing googleFamily`);
    assert.ok(font.description.trim().length > 10, `${font.id} missing description`);
    assert.ok(font.sampleText.trim().length > 0, `${font.id} missing sampleText`);
    assert.match(font.accentHex, /^#[0-9a-f]{6}$/i, `${font.id} invalid accentHex`);
    assert.match(font.suggestedCode, /^FONT_[A-Z0-9_-]{2,35}$/, `${font.id} invalid suggestedCode`);
    assert.equal(seenCodes.has(font.suggestedCode), false, `duplicate code ${font.suggestedCode}`);
    assert.equal(seenCss.has(font.cssFamily), false, `duplicate cssFamily ${font.cssFamily}`);
    seenCodes.add(font.suggestedCode);
    seenCss.add(font.cssFamily);

    assert.equal(getUnlockableFontMeta(font.id)?.id, font.id);
    assert.equal(getStudioFontLabel(font.id), font.label);
    assert.ok(getStudioFontCssFamily(font.id).includes(font.cssFamily));

    const canvasFont = buildCanvasFontDeclaration(font.id, 42, true, false);
    assert.ok(canvasFont.startsWith('bold 42px '), `unexpected canvasFont: ${canvasFont}`);
    assert.ok(canvasFont.includes(font.cssFamily), `canvasFont missing cssFamily: ${canvasFont}`);
  }
});

test('token target resolution handles legacy theme tokens, explicit theme tokens, and 80 font tokens', () => {
  assert.deepEqual(resolveTokenTarget({ themeId: 'zelda-hyrule' }), {
    rewardKind: 'theme',
    themeId: 'zelda-hyrule',
  });
  assert.deepEqual(resolveTokenTarget({ rewardKind: 'theme', themeId: 'simpsons-springfield' }), {
    rewardKind: 'theme',
    themeId: 'simpsons-springfield',
  });
  assert.deepEqual(resolveTokenTarget({ rewardKind: 'font', fontId: 'bangers' }), {
    rewardKind: 'font',
    fontId: 'bangers',
  });
  assert.equal(resolveTokenTarget({ rewardKind: 'font', themeId: 'zelda-hyrule' }), null);
  assert.equal(resolveTokenTarget({ rewardKind: 'theme', fontId: 'bangers' }), null);
  assert.equal(resolveTokenTarget({ rewardKind: 'font', fontId: 'not-a-real-font' }), null);

  assert.equal(
    formatTokenRewardSummary({ rewardKind: 'font', fontId: 'press-start-2p' }),
    'Fuente: Press Start 8-Bit'
  );
  assert.equal(normalizeTokenCode(' font_bangers 26 '), 'FONT_BANGERS_26');
  assert.equal(isValidTokenCode('FONT_BANGERS'), true);
});

test('Firestore rules, blueprint, and index.html Google Fonts stylesheets are 100% synced with all 80 fonts', () => {
  const root = process.cwd();
  const blueprint = JSON.parse(fs.readFileSync(path.join(root, 'firebase-blueprint.json'), 'utf8'));
  const draftRules = fs.readFileSync(path.join(root, 'DRAFT_firestore.rules'), 'utf8');
  const rules = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

  const expectedFontIds = [...UNLOCKABLE_FONT_IDS];
  assert.deepEqual(blueprint.entities.ThemeToken.properties.fontId.enum, expectedFontIds);
  assert.deepEqual(blueprint.entities.ClaimableCode.properties.fontId.enum, expectedFontIds);
  assert.deepEqual(blueprint.entities.UserUnlockedFont.properties.fontId.enum, expectedFontIds);
  assert.ok(blueprint.firestore['/users/{userId}/unlocked_fonts/{fontId}']);

  for (const fontId of expectedFontIds) {
    assert.ok(draftRules.includes(`'${fontId}'`), `DRAFT_firestore.rules missing ${fontId}`);
    assert.ok(rules.includes(`'${fontId}'`), `firestore.rules missing ${fontId}`);
  }

  assert.ok(draftRules.includes('match /users/{userId}/unlocked_fonts/{fontId}'));
  assert.ok(rules.includes('match /users/{userId}/unlocked_fonts/{fontId}'));

  const googleUrls = getGoogleFontsStylesheetUrls();
  assert.equal(googleUrls.length, 4);
  for (const font of CREATOR_UNLOCKABLE_FONTS) {
    const encodedToken = `family=${font.googleFamily}`;
    assert.ok(
      indexHtml.includes(encodedToken),
      `index.html Google Fonts <link> missing ${encodedToken}`
    );
  }
});

test('UI font selector supports default, 4 base fonts, all 80 unlockable fonts, and global CSS bootstrap', () => {
  assert.equal(UI_FONT_STORAGE_KEY, 'jdstudio_ui_font_v1');
  assert.equal(isValidUiFontChoiceId('default'), true);
  assert.equal(isValidUiFontChoiceId('sans'), true);
  assert.equal(isValidUiFontChoiceId('comic'), true);
  assert.equal(isValidUiFontChoiceId('not-a-font'), false);

  assert.equal(resolveUiFontCssFamily('default'), DEFAULT_UI_FONT_CSS);
  assert.equal(resolveUiFontCssFamily('sans'), DEFAULT_UI_FONT_CSS);
  assert.equal(getUiFontLabel('default'), 'Original (Plus Jakarta)');

  for (const font of CREATOR_UNLOCKABLE_FONTS) {
    assert.equal(isValidUiFontChoiceId(font.id), true);
    assert.ok(resolveUiFontCssFamily(font.id).includes(font.cssFamily));
    assert.equal(getUiFontLabel(font.id), font.label);
  }

  const root = process.cwd();
  const indexCss = fs.readFileSync(path.join(root, 'src/index.css'), 'utf8');
  const mainTsx = fs.readFileSync(path.join(root, 'src/main.tsx'), 'utf8');
  assert.ok(indexCss.includes('--studio-ui-font:'), 'index.css missing --studio-ui-font');
  assert.ok(indexCss.includes('font-family: var(--studio-ui-font);'), 'index.css not applying --studio-ui-font');
  assert.ok(mainTsx.includes('applyUiFontToDom(getStoredUiFont())'), 'main.tsx not bootstrapping UI font');
});

