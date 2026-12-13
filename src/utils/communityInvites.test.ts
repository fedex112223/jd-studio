import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampCardScale,
  clampPreviewOffset,
  computePinchScale,
  DEFAULT_COMMUNITY_INVITE_DRAFT,
  getButtonBlueStyle,
  INVITE_BLUE_TONE_OPTIONS,
  INVITE_MAX_SCALE,
  INVITE_MIN_SCALE,
  normalizeHexColor,
  sanitizeHttpUrl,
  sanitizeIconSrc,
  validateInviteDraft,
} from './communityInvites';

test('sanitizeHttpUrl normalizes clean domains and rejects dangerous schemes', () => {
  assert.equal(sanitizeHttpUrl('discord.gg/4XWZmVvm3'), 'https://discord.gg/4XWZmVvm3');
  assert.equal(sanitizeHttpUrl('https://example.com/invite'), 'https://example.com/invite');
  assert.equal(sanitizeHttpUrl('http://community.test/join'), 'http://community.test/join');

  assert.equal(sanitizeHttpUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeHttpUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(sanitizeHttpUrl('vbscript:msgbox(1)'), null);
  assert.equal(sanitizeHttpUrl(''), null);
  assert.equal(sanitizeHttpUrl('not-a-domain'), null);
});

test('sanitizeIconSrc permits safe raster data URLs and https URLs while blocking SVG/XSS', () => {
  const validPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  assert.equal(sanitizeIconSrc(validPng), validPng);
  assert.equal(sanitizeIconSrc('https://cdn.example.com/icon.png'), 'https://cdn.example.com/icon.png');

  assert.equal(sanitizeIconSrc('data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+'), '');
  assert.equal(sanitizeIconSrc('javascript:alert(1)'), '');
  assert.equal(sanitizeIconSrc(''), '');
});

test('two-finger pinch scale and screen drag offsets clamp cleanly within limits', () => {
  assert.equal(computePinchScale(1, 100, 150), 1.5);
  assert.equal(computePinchScale(1, 100, 400), INVITE_MAX_SCALE);
  assert.equal(computePinchScale(1, 100, 10), INVITE_MIN_SCALE);
  assert.equal(computePinchScale(1.2, 0, 200), 1.2);

  assert.equal(clampCardScale(Number.NaN), 1);
  assert.equal(clampPreviewOffset(5000), 1200);
  assert.equal(clampPreviewOffset(-5000), -1200);
  assert.equal(clampPreviewOffset(142.7), 143);
});

test('validateInviteDraft enforces required fields, safe URLs, and normalized colors', () => {
  const valid = validateInviteDraft({
    ...DEFAULT_COMMUNITY_INVITE_DRAFT,
    communityName: '  Kamraland   ',
    linkUrl: 'discord.gg/4XWZmVvm3',
    bgColor1: '#abc',
    cardScale: 3.5,
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.clean.communityName, 'Kamraland');
    assert.equal(valid.clean.linkUrl, 'https://discord.gg/4XWZmVvm3');
    assert.equal(valid.clean.bgColor1, '#aabbcc');
    assert.equal(valid.clean.cardScale, INVITE_MAX_SCALE);
  }

  const missingTitle = validateInviteDraft({
    ...DEFAULT_COMMUNITY_INVITE_DRAFT,
    communityName: '   ',
  });
  assert.equal(missingTitle.ok, false);

  const badLink = validateInviteDraft({
    ...DEFAULT_COMMUNITY_INVITE_DRAFT,
    linkUrl: 'javascript:alert(document.cookie)',
  });
  assert.equal(badLink.ok, false);
});

test('normalizeHexColor and blue button tones stay valid and unmistakably blue', () => {
  assert.equal(normalizeHexColor('#38BDF8', '#000000'), '#38bdf8');
  assert.equal(normalizeHexColor('invalid', '#1d4ed8'), '#1d4ed8');
  for (const option of INVITE_BLUE_TONE_OPTIONS) {
    const style = getButtonBlueStyle(option.id);
    assert.equal(style.id, option.id);
    assert.ok(style.gradient.includes('linear-gradient'));
  }
});
