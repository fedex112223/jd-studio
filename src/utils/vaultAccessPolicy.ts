export const CREATOR_EMAIL_LOWER = 'jonascapo283@gmail.com';

export function isVerifiedCreatorEmail(
  email: string | null | undefined,
  emailVerified: boolean | null | undefined
): boolean {
  if (!emailVerified || typeof email !== 'string') return false;
  return email.trim().toLowerCase() === CREATOR_EMAIL_LOWER;
}

export interface CreatorEscrowAccessParams {
  userUid?: string | null;
  userEmail?: string | null;
  userEmailVerified?: boolean | null;
  vaultExistsInCloud: boolean;
  parentOwnerUid?: string | null;
}

export function canAccessCreatorEscrow(params: CreatorEscrowAccessParams): boolean {
  if (!params.userUid || !params.userEmailVerified) {
    return false;
  }
  if (isVerifiedCreatorEmail(params.userEmail, params.userEmailVerified)) {
    return true;
  }
  if (!params.vaultExistsInCloud || !params.parentOwnerUid) {
    return false;
  }
  return params.parentOwnerUid === params.userUid;
}

export interface CreatorEscrowWriteParams extends CreatorEscrowAccessParams {
  dekBase64?: string | null;
}

export function canWriteCreatorEscrow(params: CreatorEscrowWriteParams): boolean {
  if (!params.vaultExistsInCloud) {
    return false;
  }
  if (
    typeof params.parentOwnerUid !== 'string' ||
    params.parentOwnerUid.length < 1 ||
    params.parentOwnerUid.length > 128
  ) {
    return false;
  }
  if (
    typeof params.dekBase64 !== 'string' ||
    params.dekBase64.length < 16 ||
    params.dekBase64.length > 256
  ) {
    return false;
  }
  return canAccessCreatorEscrow(params);
}

export interface EscrowLookupResult {
  ok: boolean;
  dekBase64: string | null;
}

export function shouldBackfillCreatorEscrow(
  lookupResult: EscrowLookupResult,
  writeParams: CreatorEscrowWriteParams
): boolean {
  if (!lookupResult.ok || lookupResult.dekBase64) {
    return false;
  }
  return canWriteCreatorEscrow(writeParams);
}

export function shouldProbeFirestoreForVaultRead(params: {
  source?: 'cloud' | 'server' | 'local';
  userEmailVerified?: boolean | null;
}): boolean {
  if (params.source === 'cloud') {
    return true;
  }
  return Boolean(params.userEmailVerified);
}

export function shouldMutateFirestoreForVaultDelete(params: {
  userUid?: string | null;
  userEmailVerified?: boolean | null;
}): boolean {
  return Boolean(params.userUid && params.userEmailVerified);
}

export function canDeleteCloudVault(params: {
  userUid?: string | null;
  userEmail?: string | null;
  userEmailVerified?: boolean | null;
  parentOwnerUid?: string | null;
}): boolean {
  if (!params.userUid || !params.userEmailVerified) {
    return false;
  }
  if (isVerifiedCreatorEmail(params.userEmail, params.userEmailVerified)) {
    return true;
  }
  if (typeof params.parentOwnerUid !== 'string' || !params.parentOwnerUid) {
    return false;
  }
  return params.parentOwnerUid === params.userUid;
}

export function planVaultChunkIdsToDelete(params: {
  listedIds: Iterable<string>;
  chunkCount?: number | null;
  maxChunks?: number;
}): string[] {
  const cap = Math.max(1, Math.min(100, Math.round(params.maxChunks ?? 50)));
  const ids = new Set<string>();
  for (const id of params.listedIds) {
    if (typeof id === 'string' && id.trim()) {
      ids.add(id.trim());
    }
  }
  const safeCount = Math.max(0, Math.min(cap, Math.round(Number(params.chunkCount) || 0)));
  for (let i = 0; i < safeCount; i++) {
    ids.add(String(i));
  }
  return Array.from(ids);
}
