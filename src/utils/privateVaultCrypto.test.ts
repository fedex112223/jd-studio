import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decryptProjectAndDekWithPassword,
  decryptProjectWithDek,
  deriveAuthProof,
  encryptProjectWithDek,
  encryptProjectWithPassword,
  toPublicVaultSummary,
  unwrapDekWithPassword,
  wrapDekWithPassword,
} from './privateVaultCrypto';
import { PrivateProjectVaultRecord, Project } from '../types/animation';

function buildSampleAnimationProject(): Project {
  return {
    id: 'proj-priv-audit-1',
    name: 'Escena Animación 2D & Dibujo',
    mode: 'animation',
    width: 1080,
    height: 1920,
    dpi: 150,
    fps: 12,
    paperColor: '#ffffff',
    updatedAt: 1734150000000,
    layers: [
      { id: 'layer-sketch', name: 'Boceto', visible: true, opacity: 0.7 },
      {
        id: 'layer-ink',
        name: 'Tinta',
        visible: true,
        opacity: 1,
        blendMode: 'source-over',
      },
    ],
    frames: [
      {
        id: 'frame-1',
        exposure: 1,
        elements: [
          {
            id: 'el-stroke-1',
            type: 'path',
            layerId: 'layer-ink',
            x: 120,
            y: 240,
            fill: 'transparent',
            stroke: '#111827',
            strokeWidth: 6,
            opacity: 1,
            brushStyle: 'ink',
            points: [
              { x: 120, y: 240 },
              { x: 260, y: 310 },
              { x: 420, y: 280 },
            ],
            pointWidths: [5, 7, 4],
          },
          {
            id: 'el-bitmap-1',
            type: 'bitmap',
            layerId: 'layer-sketch',
            dataUrl:
              'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ioAAAAASUVORK5CYII=',
            x: 100,
            y: 120,
            width: 300,
            height: 300,
            fill: 'transparent',
            stroke: 'transparent',
            strokeWidth: 0,
            opacity: 1,
          },
        ],
      },
      {
        id: 'frame-2',
        elements: [
          {
            id: 'el-stroke-2',
            type: 'path',
            layerId: 'layer-ink',
            x: 140,
            y: 260,
            fill: 'transparent',
            stroke: '#e11d48',
            strokeWidth: 10,
            opacity: 0.9,
            points: [
              { x: 140, y: 260 },
              { x: 300, y: 360 },
            ],
          },
        ],
      },
    ],
    cameraEnabled: true,
    cameraKeyframes: [
      { frameIndex: 0, x: 0, y: 0, zoom: 1, rotation: 0, shake: 0 },
      { frameIndex: 1, x: 24, y: -18, zoom: 1.15, rotation: 3, shake: 0 },
    ],
    audio: {
      dataUrl: 'data:audio/mp3;base64,SUQz',
      name: 'voz_escena.mp3',
      duration: 2.5,
      volume: 0.85,
      offsetSeconds: 0,
      syncToAudio: true,
      peaks: [0.2, 0.7, 0.4],
    },
  };
}

test('encrypts and decrypts complete 2D animation & drawing content without data loss', async () => {
  const original = buildSampleAnimationProject();
  const encrypted = await encryptProjectWithPassword(original, 'ClaveSuperSegura2026!');

  assert.equal(encrypted.cryptoPayload.keyVersion, 2);
  assert.ok(encrypted.cryptoPayload.wrappedDek?.startsWith('v2:'));
  assert.ok(encrypted.cryptoPayload.ciphertextBase64.length > 40);

  const decrypted = await decryptProjectAndDekWithPassword(
    encrypted.cryptoPayload,
    'ClaveSuperSegura2026!'
  );

  assert.deepEqual(decrypted.project, original);
  assert.equal(decrypted.dekBase64, encrypted.dekBase64);
});

test('password change preserves existing DEK and all saved artwork while rejecting old password', async () => {
  const original = buildSampleAnimationProject();
  const initial = await encryptProjectWithPassword(original, 'clave-inicial-123');

  // Re-wrap existing DEK with new password (what owner & creator rename/rekey does)
  const rewrapped = await wrapDekWithPassword(initial.dekBase64, 'nueva-clave-456');

  const updatedPayload = {
    ...initial.cryptoPayload,
    iterations: rewrapped.iterations,
    saltBase64: rewrapped.saltBase64,
    wrappedDek: rewrapped.wrappedDek,
    keyVersion: 2,
  };

  // New password decrypts exact DEK and intact animation frames/strokes/bitmaps
  const unlockedWithNew = await decryptProjectAndDekWithPassword(updatedPayload, 'nueva-clave-456');
  assert.equal(unlockedWithNew.dekBase64, initial.dekBase64);
  assert.deepEqual(unlockedWithNew.project, original);

  // Old password or tampered salt/iterations fail cleanly
  await assert.rejects(() =>
    unwrapDekWithPassword(
      updatedPayload.wrappedDek,
      'clave-inicial-123',
      updatedPayload.saltBase64,
      updatedPayload.iterations
    )
  );
  await assert.rejects(() =>
    unwrapDekWithPassword(
      updatedPayload.wrappedDek,
      'nueva-clave-456',
      initial.cryptoPayload.saltBase64,
      updatedPayload.iterations
    )
  );
  await assert.rejects(() =>
    unwrapDekWithPassword(updatedPayload.wrappedDek, 'nueva-clave-456', updatedPayload.saltBase64, 50000)
  );
});

test('editing project content with DEK preserves password unlock capability', async () => {
  const original = buildSampleAnimationProject();
  const initial = await encryptProjectWithPassword(original, 'clave-estudio-789');

  const edited: Project = {
    ...original,
    name: 'Escena Editada v2',
    updatedAt: original.updatedAt + 5000,
    frames: [
      ...original.frames,
      {
        id: 'frame-3',
        elements: [
          {
            id: 'el-stroke-3',
            type: 'path',
            layerId: 'layer-sketch',
            x: 500,
            y: 600,
            fill: 'transparent',
            stroke: '#38bdf8',
            strokeWidth: 14,
            opacity: 1,
            points: [
              { x: 500, y: 600 },
              { x: 700, y: 650 },
            ],
          },
        ],
      },
    ],
  };

  const reencryptedContent = await encryptProjectWithDek(edited, initial.dekBase64);
  const savedPayload = {
    ...initial.cryptoPayload,
    ivBase64: reencryptedContent.ivBase64,
    ciphertextBase64: reencryptedContent.ciphertextBase64,
  };

  // Creator opening directly via DEK sees all 3 frames & elements
  const creatorOpened = await decryptProjectWithDek(
    savedPayload.ciphertextBase64,
    savedPayload.ivBase64,
    initial.dekBase64
  );
  assert.deepEqual(creatorOpened, edited);

  // Normal user opening with password also sees all 3 frames & elements
  const userOpened = await decryptProjectAndDekWithPassword(savedPayload, 'clave-estudio-789');
  assert.deepEqual(userOpened.project, edited);
});

test('deriveAuthProof is deterministic and isolates salts/passwords', async () => {
  const saltA = Buffer.from('0123456789abcdef').toString('base64');
  const saltB = Buffer.from('fedcba9876543210').toString('base64');

  const proof1 = await deriveAuthProof('MiClave99', saltA, 150000);
  const proof2 = await deriveAuthProof('MiClave99', saltA, 150000);
  const proofDiffSalt = await deriveAuthProof('MiClave99', saltB, 150000);
  const proofDiffPass = await deriveAuthProof('OtraClave', saltA, 150000);

  assert.equal(proof1, proof2);
  assert.notEqual(proof1, proofDiffSalt);
  assert.notEqual(proof1, proofDiffPass);
});

test('supports legacy v1 direct PBKDF2 vault decryption without wrappedDek', async () => {
  const original = buildSampleAnimationProject();
  const encoder = new TextEncoder();
  const salt = new Uint8Array(16).fill(7);
  const iv = new Uint8Array(12).fill(3);

  const baseKey = await globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode('legacy-pass-123'),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  const aesKey = await globalThis.crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );
  const ciphertext = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    encoder.encode(JSON.stringify(original))
  );

  const v1Payload = {
    algorithm: 'AES-GCM' as const,
    kdf: 'PBKDF2-SHA256' as const,
    iterations: 150000,
    saltBase64: Buffer.from(salt).toString('base64'),
    ivBase64: Buffer.from(iv).toString('base64'),
    ciphertextBase64: Buffer.from(ciphertext).toString('base64'),
    keyVersion: 1,
  };

  const result = await decryptProjectAndDekWithPassword(v1Payload, 'legacy-pass-123');
  assert.equal(result.dekBase64, undefined);
  assert.deepEqual(result.project, original);
});

test('toPublicVaultSummary exposes safe crypto metadata from record.crypto without secrets', async () => {
  const original = buildSampleAnimationProject();
  const encrypted = await encryptProjectWithPassword(original, 'pass-summary-test');

  const record: PrivateProjectVaultRecord = {
    id: 'vault-summary-1',
    publicName: 'Proyecto Seguro',
    ownerAlias: 'Estudio',
    ownerUid: 'uid-1',
    mode: 'animation',
    width: 1080,
    height: 1920,
    fps: 12,
    frameCount: 2,
    layerCount: 2,
    authSalt: encrypted.authSalt,
    createdAt: 1734150000000,
    updatedAt: 1734150000000,
    localAuthHash: encrypted.localAuthHash,
    dekBase64: encrypted.dekBase64,
    crypto: encrypted.cryptoPayload,
    source: 'cloud',
  };

  const summary = toPublicVaultSummary(record) as unknown as Record<string, unknown>;
  assert.equal(summary.algorithm, 'AES-GCM');
  assert.equal(summary.kdf, 'PBKDF2-SHA256');
  assert.equal(summary.iterations, 150000);
  assert.equal(summary.saltBase64, encrypted.cryptoPayload.saltBase64);
  assert.equal(summary.ivBase64, encrypted.cryptoPayload.ivBase64);
  assert.equal(summary.wrappedDek, encrypted.cryptoPayload.wrappedDek);
  assert.equal(summary.keyVersion, 2);

  // Must never leak secret material or raw ciphertext into summary listings
  assert.equal('dekBase64' in summary, false);
  assert.equal('localAuthHash' in summary, false);
  assert.equal('ciphertextBase64' in summary, false);
  assert.equal('crypto' in summary, false);
});
