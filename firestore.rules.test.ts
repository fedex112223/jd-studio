// Verification checklist against Firestore Rules Emulator / Red-Team suite
export const DIRTY_DOZEN_PAYLOAD_TESTS = [
  { id: 1, name: 'Unauthenticated Create on /private_vaults', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unverified Email Create on /private_vaults', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Identity Spoofing (ownerUid != request.auth.uid)', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Shadow Field Injection (extra ghost key)', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'ID Poisoning (invalid or >64 char vaultId)', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Timestamp Tampering (updatedAt != request.time)', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Immutable Field Mutation (ownerUid/createdAt/id)', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Cross-User Update on /private_vaults', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Cross-User Delete on /private_vaults', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Unscoped List Query without isSearchable/ownerUid guard', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Value Poisoning / Oversized Chunk (>700KB)', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Orphan or Cross-Owner Chunk Write on /chunks', expected: 'PERMISSION_DENIED' },
  { id: 13, name: 'Unauthorized Read/List on /private_vaults/{id}/creator_access', expected: 'PERMISSION_DENIED' },
  { id: 14, name: 'Non-Creator Write or Read on /theme_tokens', expected: 'PERMISSION_DENIED' },
  { id: 15, name: 'Enumeration List Query on /claimable_codes', expected: 'PERMISSION_DENIED' },
  { id: 16, name: 'Forged Theme Unlock with Inactive or Fake Token Code', expected: 'PERMISSION_DENIED' },
] as const;
