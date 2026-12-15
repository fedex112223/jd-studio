import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAccessCreatorEscrow,
  canDeleteCloudVault,
  canWriteCreatorEscrow,
  isVerifiedCreatorEmail,
  planVaultChunkIdsToDelete,
  shouldBackfillCreatorEscrow,
  shouldMutateFirestoreForVaultDelete,
  shouldProbeFirestoreForVaultRead,
} from './vaultAccessPolicy';

const VALID_DEK = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789abcdef==';

test('unauthenticated users never pass creator_access read/write or backfill gates', () => {
  assert.equal(
    canAccessCreatorEscrow({
      userUid: null,
      userEmail: null,
      userEmailVerified: false,
      vaultExistsInCloud: true,
      parentOwnerUid: 'owner-1',
    }),
    false
  );

  assert.equal(
    canWriteCreatorEscrow({
      userUid: undefined,
      userEmail: undefined,
      userEmailVerified: undefined,
      vaultExistsInCloud: true,
      parentOwnerUid: 'owner-1',
      dekBase64: VALID_DEK,
    }),
    false
  );

  assert.equal(
    shouldBackfillCreatorEscrow(
      { ok: true, dekBase64: null },
      {
        userUid: null,
        userEmail: null,
        userEmailVerified: false,
        vaultExistsInCloud: true,
        parentOwnerUid: 'owner-1',
        dekBase64: VALID_DEK,
      }
    ),
    false
  );
});

test('unverified email accounts never touch creator_access', () => {
  assert.equal(isVerifiedCreatorEmail('jonascapo283@gmail.com', false), false);
  assert.equal(isVerifiedCreatorEmail('JonasCapo283@gmail.com', true), true);

  assert.equal(
    canAccessCreatorEscrow({
      userUid: 'owner-1',
      userEmail: 'owner@example.com',
      userEmailVerified: false,
      vaultExistsInCloud: true,
      parentOwnerUid: 'owner-1',
    }),
    false
  );
});

test('non-owner, non-creator users cannot read or write another user creator_access', () => {
  assert.equal(
    canAccessCreatorEscrow({
      userUid: 'friend-uid',
      userEmail: 'friend@example.com',
      userEmailVerified: true,
      vaultExistsInCloud: true,
      parentOwnerUid: 'owner-uid',
    }),
    false
  );

  assert.equal(
    canWriteCreatorEscrow({
      userUid: 'friend-uid',
      userEmail: 'friend@example.com',
      userEmailVerified: true,
      vaultExistsInCloud: true,
      parentOwnerUid: 'owner-uid',
      dekBase64: VALID_DEK,
    }),
    false
  );
});

test('verified vault owner and verified creator can read/write only when parent vault exists', () => {
  assert.equal(
    canAccessCreatorEscrow({
      userUid: 'owner-uid',
      userEmail: 'owner@example.com',
      userEmailVerified: true,
      vaultExistsInCloud: true,
      parentOwnerUid: 'owner-uid',
    }),
    true
  );

  // Server-only or deleted vault without Firestore parent cannot be written
  assert.equal(
    canWriteCreatorEscrow({
      userUid: 'creator-uid',
      userEmail: 'jonascapo283@gmail.com',
      userEmailVerified: true,
      vaultExistsInCloud: false,
      parentOwnerUid: 'owner-uid',
      dekBase64: VALID_DEK,
    }),
    false
  );

  // Valid cloud vault lets verified creator write escrow matching parentOwnerUid
  assert.equal(
    canWriteCreatorEscrow({
      userUid: 'creator-uid',
      userEmail: 'JonasCapo283@gmail.com',
      userEmailVerified: true,
      vaultExistsInCloud: true,
      parentOwnerUid: 'owner-uid',
      dekBase64: VALID_DEK,
    }),
    true
  );
});

test('failed lookup never cascades into a write attempt on creator_access/key', () => {
  assert.equal(
    shouldBackfillCreatorEscrow(
      { ok: false, dekBase64: null },
      {
        userUid: 'creator-uid',
        userEmail: 'jonascapo283@gmail.com',
        userEmailVerified: true,
        vaultExistsInCloud: true,
        parentOwnerUid: 'owner-uid',
        dekBase64: VALID_DEK,
      }
    ),
    false
  );

  assert.equal(
    shouldBackfillCreatorEscrow(
      { ok: true, dekBase64: null },
      {
        userUid: 'creator-uid',
        userEmail: 'jonascapo283@gmail.com',
        userEmailVerified: true,
        vaultExistsInCloud: true,
        parentOwnerUid: 'owner-uid',
        dekBase64: VALID_DEK,
      }
    ),
    true
  );

  assert.equal(
    shouldBackfillCreatorEscrow(
      { ok: true, dekBase64: VALID_DEK },
      {
        userUid: 'creator-uid',
        userEmail: 'jonascapo283@gmail.com',
        userEmailVerified: true,
        vaultExistsInCloud: true,
        parentOwnerUid: 'owner-uid',
        dekBase64: VALID_DEK,
      }
    ),
    false
  );
});

test('server/local vaults skip unauthenticated Firestore probes and deletes', () => {
  assert.equal(
    shouldProbeFirestoreForVaultRead({ source: 'server', userEmailVerified: false }),
    false
  );
  assert.equal(
    shouldProbeFirestoreForVaultRead({ source: 'local', userEmailVerified: null }),
    false
  );
  assert.equal(
    shouldProbeFirestoreForVaultRead({ source: 'cloud', userEmailVerified: false }),
    true
  );
  assert.equal(
    shouldProbeFirestoreForVaultRead({ source: 'server', userEmailVerified: true }),
    true
  );

  assert.equal(
    shouldMutateFirestoreForVaultDelete({ userUid: null, userEmailVerified: false }),
    false
  );
  assert.equal(
    shouldMutateFirestoreForVaultDelete({ userUid: 'u1', userEmailVerified: false }),
    false
  );
  assert.equal(
    shouldMutateFirestoreForVaultDelete({ userUid: 'u1', userEmailVerified: true }),
    true
  );
});

test('canDeleteCloudVault allows verified owner or verified creator and blocks everyone else', () => {
  assert.equal(
    canDeleteCloudVault({
      userUid: null,
      userEmail: 'jonascapo283@gmail.com',
      userEmailVerified: true,
      parentOwnerUid: 'owner-1',
    }),
    false
  );
  assert.equal(
    canDeleteCloudVault({
      userUid: 'creator-uid',
      userEmail: 'jonascapo283@gmail.com',
      userEmailVerified: false,
      parentOwnerUid: 'owner-1',
    }),
    false
  );
  assert.equal(
    canDeleteCloudVault({
      userUid: 'other-uid',
      userEmail: 'other@example.com',
      userEmailVerified: true,
      parentOwnerUid: 'owner-1',
    }),
    false
  );
  assert.equal(
    canDeleteCloudVault({
      userUid: 'owner-1',
      userEmail: 'owner@example.com',
      userEmailVerified: true,
      parentOwnerUid: 'owner-1',
    }),
    true
  );
  assert.equal(
    canDeleteCloudVault({
      userUid: 'TbX7RdoX4ndw3A77DwF3NGy3Ubs2',
      userEmail: 'jonascapo283@gmail.com',
      userEmailVerified: true,
      parentOwnerUid: 'different-owner-uid',
    }),
    true
  );
  assert.equal(
    canDeleteCloudVault({
      userUid: 'TbX7RdoX4ndw3A77DwF3NGy3Ubs2',
      userEmail: 'jonascapo283@gmail.com',
      userEmailVerified: true,
      parentOwnerUid: null,
    }),
    true
  );
});

test('planVaultChunkIdsToDelete combines listed IDs with bounded 0..chunkCount-1 fallback', () => {
  assert.deepEqual(
    planVaultChunkIdsToDelete({
      listedIds: ['0', '2'],
      chunkCount: 3,
      maxChunks: 50,
    }).sort(),
    ['0', '1', '2']
  );

  assert.deepEqual(
    planVaultChunkIdsToDelete({
      listedIds: [],
      chunkCount: 2,
      maxChunks: 50,
    }),
    ['0', '1']
  );
});
