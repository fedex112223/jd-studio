import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildJdArtworkPromptForGeminiHelium,
  canAccessArtworkMaterial,
  convertArtworkMaterialToStudioMaterial,
  DEFAULT_JD_ARTWORK_BASE_URL,
  evaluateArtworkSessionAndToken,
  hasValidArtworkAccessToken,
  isJdArtworkSessionExpired,
  mapArtworkCategoryToStudioCategory,
  normalizeJdArtworkApiBaseUrl,
  parseJdArtworkMaterialsPayload,
  parseRedeemAccessTokenResponse,
  parseVerifyAccessTokenResponse,
  resolveEffectiveJdArtworkBaseUrl,
  resolveJdArtworkAssetUrl,
} from './jdArtworkPure';

test('normalizeJdArtworkApiBaseUrl validates protocols and blocks unsafe metadata hosts', () => {
  assert.deepEqual(normalizeJdArtworkApiBaseUrl(''), { valid: true, normalized: '' });
  assert.deepEqual(normalizeJdArtworkApiBaseUrl('https://jd-artwork.onrender.com///'), {
    valid: true,
    normalized: 'https://jd-artwork.onrender.com',
  });
  assert.equal(normalizeJdArtworkApiBaseUrl('ftp://bad.example.com').valid, false);
  assert.equal(normalizeJdArtworkApiBaseUrl('http://169.254.169.254/latest').valid, false);
  assert.equal(normalizeJdArtworkApiBaseUrl('https://user:pass@example.com').valid, false);
});

test('resolveJdArtworkAssetUrl resolves relative paths against API base and preserves data URLs', () => {
  assert.equal(
    resolveJdArtworkAssetUrl('/assets/eyes.png', 'https://jd-artwork.example.com/'),
    'https://jd-artwork.example.com/assets/eyes.png'
  );
  assert.equal(
    resolveJdArtworkAssetUrl('https://cdn.example.com/x.webp', 'https://jd-artwork.example.com'),
    'https://cdn.example.com/x.webp'
  );
  assert.equal(
    resolveJdArtworkAssetUrl('data:image/png;base64,AAA', 'https://jd-artwork.example.com'),
    'data:image/png;base64,AAA'
  );
});

test('parseJdArtworkMaterialsPayload normalizes upstream items, categories, and studio category mapping', () => {
  const parsed = parseJdArtworkMaterialsPayload(
    {
      sourceApp: 'jd-artwork',
      page: 1,
      limit: 12,
      total: 2,
      items: [
        {
          id: 'eye-1',
          title: 'Ojos Sakuga',
          category: 'Ojos',
          imageUrl: '/media/eye1.png',
          width: 400,
          height: 180,
          format: 'png',
          requiresToken: true,
          tags: ['anime', 'rig'],
        },
        {
          id: 'prop-2',
          title: 'Espada Cel',
          category: 'Props',
          imageUrl: 'https://cdn.jdartwork.dev/sword.webp',
          width: 800,
          height: 800,
          format: 'webp',
        },
      ],
    },
    'https://api.jdartwork.dev'
  );

  assert.equal(parsed.items.length, 2);
  assert.equal(parsed.items[0].imageUrl, 'https://api.jdartwork.dev/media/eye1.png');
  assert.equal(parsed.items[0].studioCategory, 'Ojos');
  assert.equal(parsed.items[0].requiresToken, true);
  assert.equal(parsed.items[1].studioCategory, 'Otros');
  assert.deepEqual(parsed.categories, ['Ojos', 'Props']);
  assert.equal(mapArtworkCategoryToStudioCategory('Bocas Expresivas'), 'Bocas');
  assert.equal(mapArtworkCategoryToStudioCategory('Fondos Escena'), 'Fondos Dinámicos');
});

test('evaluateArtworkSessionAndToken accurately detects verified creator session and active tokens', () => {
  const guestNoToken = evaluateArtworkSessionAndToken({
    userEmail: 'viewer@example.com',
    emailVerified: true,
    redeemedThemesCount: 0,
    redeemedFontsCount: 0,
    manualTokenActive: false,
  });
  assert.equal(guestNoToken.creatorSessionActive, false);
  assert.equal(guestNoToken.tokenActive, false);
  assert.equal(guestNoToken.accessGranted, false);

  const creatorUnverified = evaluateArtworkSessionAndToken({
    userEmail: 'jonascapo283@gmail.com',
    emailVerified: false,
  });
  assert.equal(creatorUnverified.creatorSessionActive, false);

  const creatorVerified = evaluateArtworkSessionAndToken({
    userEmail: 'JonasCapo283@gmail.com',
    emailVerified: true,
  });
  assert.equal(creatorVerified.creatorSessionActive, true);
  assert.equal(creatorVerified.accessGranted, true);

  const userWithManualToken = evaluateArtworkSessionAndToken({
    userEmail: 'artist@example.com',
    emailVerified: true,
    manualTokenActive: true,
    manualTokenCode: 'ART2026',
  });
  assert.equal(userWithManualToken.creatorSessionActive, false);
  assert.equal(userWithManualToken.tokenActive, true);
  assert.equal(userWithManualToken.activeTokenLabel, 'Token ART2026');

  assert.equal(
    canAccessArtworkMaterial({ requiresToken: false, creatorOnly: false }, guestNoToken),
    true
  );
  assert.equal(
    canAccessArtworkMaterial({ requiresToken: true, creatorOnly: false }, guestNoToken),
    false
  );
  assert.equal(
    canAccessArtworkMaterial({ requiresToken: true, creatorOnly: false }, userWithManualToken),
    true
  );
  assert.equal(
    canAccessArtworkMaterial({ requiresToken: true, creatorOnly: true }, userWithManualToken),
    false
  );
  assert.equal(
    canAccessArtworkMaterial({ requiresToken: true, creatorOnly: true }, creatorVerified),
    true
  );
});

test('convertArtworkMaterialToStudioMaterial produces valid MaterialItem for device library', () => {
  const studioMat = convertArtworkMaterialToStudioMaterial(
    {
      id: 'mouth-09',
      title: 'Sonrisa Anime',
      category: 'Bocas',
      studioCategory: 'Bocas',
      imageUrl: 'https://jd.example.com/mouth.png',
      thumbnailUrl: 'https://jd.example.com/mouth.png',
      author: 'Jonas',
      width: 240,
      height: 120,
      format: 'png',
      tags: [],
      description: '',
      requiresToken: false,
      creatorOnly: false,
      downloadsCount: 0,
      likesCount: 0,
      createdAt: '',
      updatedAt: '',
    },
    'data:image/png;base64,TESTDATA',
    1700000000000
  );

  assert.equal(studioMat.id, 'jdaw-mouth-09');
  assert.equal(studioMat.category, 'Bocas');
  assert.equal(studioMat.dataUrl, 'data:image/png;base64,TESTDATA');
  assert.equal(studioMat.createdAt, 1700000000000);
});

test('buildJdArtworkPromptForGeminiHelium includes full REST contract and headers', () => {
  const prompt = buildJdArtworkPromptForGeminiHelium('https://jdstudio.app');
  assert.ok(prompt.includes('GET /api/materials'));
  assert.ok(prompt.includes('GET /api/health'));
  assert.ok(prompt.includes('X-JD-Creator-Token'));
  assert.ok(prompt.includes('Access-Control-Allow-Origin'));
});

test('hasApiTokenConfigured alone never grants token access to normal users', () => {
  const guest = evaluateArtworkSessionAndToken({
    userEmail: 'user@example.com',
    emailVerified: true,
    redeemedThemesCount: 0,
    redeemedFontsCount: 0,
    manualTokenActive: false,
    hasApiTokenConfigured: true,
  });
  assert.equal(guest.creatorSessionActive, false);
  assert.equal(guest.tokenActive, false);
  assert.equal(guest.accessGranted, false);
});

test('hasValidArtworkAccessToken requires valid active token for normal users and allows creator session', () => {
  assert.equal(
    hasValidArtworkAccessToken({
      creatorSessionActive: false,
      manualTokenActive: false,
      manualTokenCode: '',
    }),
    false
  );
  assert.equal(
    hasValidArtworkAccessToken({
      creatorSessionActive: false,
      manualTokenActive: true,
      manualTokenCode: 'A1',
    }),
    false
  );
  assert.equal(
    hasValidArtworkAccessToken({
      creatorSessionActive: false,
      manualTokenActive: true,
      manualTokenCode: 'ARTWORK-2026',
    }),
    true
  );
  assert.equal(
    hasValidArtworkAccessToken({
      creatorSessionActive: true,
      manualTokenActive: false,
      manualTokenCode: '',
    }),
    true
  );
  assert.equal(
    hasValidArtworkAccessToken({
      creatorSessionActive: false,
      manualTokenActive: false,
      sessionToken: 'jd_sess_abc123',
      sessionExpiresAt: Date.now() + 60_000,
    }),
    true
  );
  assert.equal(
    hasValidArtworkAccessToken({
      creatorSessionActive: false,
      manualTokenActive: false,
      sessionToken: 'jd_sess_expired',
      sessionExpiresAt: Date.now() - 10_000,
    }),
    false
  );
});

test('resolveEffectiveJdArtworkBaseUrl defaults to official JD Artwork URL and honors custom overrides', () => {
  assert.equal(
    DEFAULT_JD_ARTWORK_BASE_URL,
    'https://ais-pre-fa4242cjrmmhejr6ejiziq-530696299416.us-east5.run.app'
  );
  assert.equal(resolveEffectiveJdArtworkBaseUrl(''), DEFAULT_JD_ARTWORK_BASE_URL);
  assert.equal(resolveEffectiveJdArtworkBaseUrl(null), DEFAULT_JD_ARTWORK_BASE_URL);
  assert.equal(
    resolveEffectiveJdArtworkBaseUrl('https://custom-artwork.example.com///'),
    'https://custom-artwork.example.com'
  );
});

test('parseRedeemAccessTokenResponse handles HTTP 200 sessionToken and exact 401/403 error messages', () => {
  const success = parseRedeemAccessTokenResponse(200, {
    ok: true,
    sessionToken: 'jd_sess_xyz789',
    expiresAt: '2027-01-01T00:00:00.000Z',
  });
  assert.deepEqual(success, {
    ok: true,
    status: 200,
    sessionToken: 'jd_sess_xyz789',
    expiresAt: '2027-01-01T00:00:00.000Z',
  });

  const used401 = parseRedeemAccessTokenResponse(401, {
    ok: false,
    error: 'Este token ya fue utilizado.',
  });
  assert.deepEqual(used401, {
    ok: false,
    status: 401,
    reason: 'unauthorized',
    error: 'Este token ya fue utilizado.',
  });

  const expired403 = parseRedeemAccessTokenResponse(403, {
    error: 'El código JD-1234-ABCD ha expirado.',
  });
  assert.deepEqual(expired403, {
    ok: false,
    status: 403,
    reason: 'unauthorized',
    error: 'El código JD-1234-ABCD ha expirado.',
  });
});

test('parseVerifyAccessTokenResponse handles valid: true, 401/403 revocation, and transient errors', () => {
  assert.deepEqual(
    parseVerifyAccessTokenResponse(200, { valid: true, expiresAt: 1900000000000 }),
    {
      valid: true,
      status: 200,
      unauthorized: false,
      expiresAt: 1900000000000,
    }
  );

  assert.deepEqual(
    parseVerifyAccessTokenResponse(401, { error: 'Sesión inválida o revocada' }),
    {
      valid: false,
      status: 401,
      unauthorized: true,
      error: 'Sesión inválida o revocada',
    }
  );

  assert.deepEqual(
    parseVerifyAccessTokenResponse(200, { valid: false, error: 'Token expirado' }),
    {
      valid: false,
      status: 200,
      unauthorized: true,
      error: 'Token expirado',
    }
  );

  const transient = parseVerifyAccessTokenResponse(503, {});
  assert.equal(transient.valid, false);
  assert.equal(transient.unauthorized, false);
  assert.equal(isJdArtworkSessionExpired('2020-01-01T00:00:00.000Z', 1700000000000), true);
  assert.equal(isJdArtworkSessionExpired('2030-01-01T00:00:00.000Z', 1700000000000), false);
});


