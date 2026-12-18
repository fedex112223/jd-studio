import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query as fsQuery,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  PrivateProjectPublicSummary,
  PrivateProjectVaultRecord,
  PrivateVaultCryptoPayload,
  Project,
  UnlockedPrivateSession,
} from '../types/animation';
import {
  decryptProjectAndDekWithPassword,
  decryptProjectWithDek,
  deriveAuthProof,
  encryptProjectWithDek,
  encryptProjectWithPassword,
  getDeviceOwnerHash,
  getOrCreateDeviceOwnerSecret,
  isLocallyOwnedVaultId,
  loadLocalPrivateVaults,
  rememberOwnedVaultId,
  removeLocalPrivateVault,
  sha256Base64,
  toPublicVaultSummary,
  upsertLocalPrivateVault,
  upsertLocalPrivateVaultAsync,
  wrapDekWithPassword,
} from './privateVaultCrypto';
import { apiUrl } from './apiBase';
import { syncPrivateVaultsFromDevice } from './deviceStorage';
import { auth, db, handleFirestoreError, OperationType } from './firebaseClient';
import { isCreatorUser } from './themeTokens';
import {
  canAccessCreatorEscrow,
  canDeleteCloudVault,
  canWriteCreatorEscrow,
  EscrowLookupResult,
  planVaultChunkIdsToDelete,
  shouldBackfillCreatorEscrow,
  shouldMutateFirestoreForVaultDelete,
  shouldProbeFirestoreForVaultRead,
} from './vaultAccessPolicy';

const FIRESTORE_COLLECTION = 'private_vaults';
const CHUNK_CHAR_LIMIT = 600000;
const MAX_CHUNKS = 50;
const DIRECTORY_CACHE_TTL_MS = 12000;

export const LEGACY_VAULT_NEEDS_MIGRATION = 'LEGACY_VAULT_NEEDS_MIGRATION';
export const LEGACY_PASSWORD_REQUIRED = 'LEGACY_PASSWORD_REQUIRED';

let cloudDirectoryCache: {
  fetchedAt: number;
  authUid: string | null;
  items: PrivateProjectPublicSummary[];
} | null = null;

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`Timeout after ${ms}ms (${label})`)), ms);
    }),
  ]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

async function fetchWithTimeout(
  input: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export function invalidateCloudVaultDirectoryCache(): void {
  cloudDirectoryCache = null;
}

export function normalizeVaultSearchText(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function buildSearchTokens(publicName: string, ownerAlias?: string): string[] {
  const combined = normalizeVaultSearchText(`${publicName} ${ownerAlias || ''}`);
  const tokens = new Set<string>();
  if (combined) {
    tokens.add(combined.slice(0, 80));
  }
  const words = combined.split(/[^a-z0-9]+/).filter(Boolean);
  for (const w of words) {
    tokens.add(w.slice(0, 80));
    if (w.length >= 3) {
      tokens.add(w.slice(0, 3));
    }
    if (tokens.size >= 24) break;
  }
  if (tokens.size === 0) {
    tokens.add('vault');
  }
  return Array.from(tokens).slice(0, 24);
}

function splitCiphertextIntoChunks(ciphertextBase64: string): string[] {
  const chunks: string[] = [];
  for (let i = 0; i < ciphertextBase64.length; i += CHUNK_CHAR_LIMIT) {
    chunks.push(ciphertextBase64.slice(i, i + CHUNK_CHAR_LIMIT));
  }
  if (chunks.length === 0) {
    chunks.push('');
  }
  if (chunks.length > MAX_CHUNKS) {
    throw new Error(
      'El proyecto es demasiado grande para guardarlo en la nube (máx. ~22 MB).'
    );
  }
  return chunks;
}

function toMillis(ts: unknown): number {
  if (typeof ts === 'number' && Number.isFinite(ts)) return ts;
  if (ts instanceof Timestamp) return ts.toMillis();
  if (ts && typeof (ts as any).toMillis === 'function') {
    return (ts as any).toMillis();
  }
  return Date.now();
}

function isPermissionDeniedError(err: unknown): boolean {
  const msg = String((err as any)?.message || err || '').toLowerCase();
  const code = String((err as any)?.code || '').toLowerCase();
  return (
    code.includes('permission-denied') ||
    msg.includes('missing or insufficient permissions') ||
    msg.includes('permission_denied')
  );
}

async function buildPrivilegedHeaders(extra?: Record<string, string>): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(extra || {}),
  };
  const ownerSecret = getOrCreateDeviceOwnerSecret();
  if (ownerSecret) {
    headers['X-Owner-Device-Secret'] = ownerSecret;
  }
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const idToken = await currentUser.getIdToken();
      if (idToken) {
        headers['X-Firebase-Id-Token'] = idToken;
      }
    } catch {
      // ignore token fetch failures
    }
  }
  return headers;
}

export function isVaultOwnedByCurrentUser(
  vault: PrivateProjectPublicSummary,
  user: User | null | undefined
): boolean {
  if (user?.uid && vault.ownerUid && vault.ownerUid === user.uid) {
    return true;
  }
  if (isLocallyOwnedVaultId(vault.id)) {
    if (!vault.ownerUid || !user?.uid || vault.ownerUid === user.uid) {
      return true;
    }
  }
  return false;
}

function docToSummary(docData: Record<string, any>): PrivateProjectPublicSummary {
  return {
    id: String(docData.id || ''),
    publicName: String(docData.publicName || 'Proyecto Remoto'),
    ownerAlias: typeof docData.ownerAlias === 'string' && docData.ownerAlias ? docData.ownerAlias : undefined,
    ownerUid: typeof docData.ownerUid === 'string' ? docData.ownerUid : undefined,
    mode: docData.mode === 'drawing' ? 'drawing' : 'animation',
    width: Number(docData.width) || 1080,
    height: Number(docData.height) || 1920,
    fps: Number(docData.fps) || 12,
    frameCount: Number(docData.frameCount) || 1,
    layerCount: Number(docData.layerCount) || 1,
    authSalt: String(docData.authSalt || ''),
    createdAt: toMillis(docData.createdAt),
    updatedAt: toMillis(docData.updatedAt),
    chunkCount: Number(docData.chunkCount) || 1,
    algorithm: 'AES-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations: Number(docData.iterations) || 150000,
    saltBase64: typeof docData.saltBase64 === 'string' ? docData.saltBase64 : undefined,
    ivBase64: typeof docData.ivBase64 === 'string' ? docData.ivBase64 : undefined,
    wrappedDek: typeof docData.wrappedDek === 'string' ? docData.wrappedDek : undefined,
    keyVersion: typeof docData.keyVersion === 'number' ? docData.keyVersion : undefined,
    source: 'cloud',
  };
}

function matchesSearchQuery(summary: PrivateProjectPublicSummary, queryWords: string[]): boolean {
  if (queryWords.length === 0) return true;
  const haystack = normalizeVaultSearchText(
    `${summary.publicName || ''} ${summary.ownerAlias || ''} ${summary.id || ''}`
  );
  return queryWords.every((word) => haystack.includes(word));
}

async function fetchCloudVaultDirectory(forceRefresh = false): Promise<PrivateProjectPublicSummary[]> {
  await auth.authStateReady().catch(() => {});
  const currentUser = auth.currentUser;
  const currentAuthUid = currentUser?.uid || null;

  if (
    !forceRefresh &&
    cloudDirectoryCache &&
    cloudDirectoryCache.authUid === currentAuthUid &&
    Date.now() - cloudDirectoryCache.fetchedAt < DIRECTORY_CACHE_TTL_MS
  ) {
    return cloudDirectoryCache.items;
  }

  try {
    const byId = new Map<string, PrivateProjectPublicSummary>();

    if (isCreatorUser(currentUser)) {
      const allQ = fsQuery(collection(db, FIRESTORE_COLLECTION), limit(250));
      const snap = await getDocs(allQ);
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        if (data && typeof data.id === 'string') {
          byId.set(data.id, docToSummary(data));
        }
      });
    } else {
      const publicQ = fsQuery(
        collection(db, FIRESTORE_COLLECTION),
        where('isSearchable', '==', true),
        limit(250)
      );
      const queries = [getDocs(publicQ)];
      if (currentUser?.uid) {
        queries.push(
          getDocs(
            fsQuery(
              collection(db, FIRESTORE_COLLECTION),
              where('ownerUid', '==', currentUser.uid),
              limit(100)
            )
          )
        );
      }
      const snaps = await Promise.all(queries);
      for (const snap of snaps) {
        snap.forEach((docSnap) => {
          const data = docSnap.data();
          if (data && typeof data.id === 'string') {
            byId.set(data.id, docToSummary(data));
          }
        });
      }
    }

    const items = Array.from(byId.values());
    cloudDirectoryCache = { fetchedAt: Date.now(), authUid: currentAuthUid, items };
    return items;
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      handleFirestoreError(err, OperationType.LIST, FIRESTORE_COLLECTION);
    }
    return cloudDirectoryCache?.authUid === currentAuthUid ? cloudDirectoryCache.items : [];
  }
}

export async function searchPrivateVaults(
  query: string = '',
  forceRefresh: boolean = false
): Promise<PrivateProjectPublicSummary[]> {
  const normalizedQ = normalizeVaultSearchText(query);
  const queryWords = normalizedQ ? normalizedQ.split(' ').filter(Boolean) : [];
  const byId = new Map<string, PrivateProjectPublicSummary>();

  // 1. Query Firebase Firestore shared directory (persistent across all devices & deploys)
  const cloudItems = await fetchCloudVaultDirectory(forceRefresh);
  for (const item of cloudItems) {
    if (matchesSearchQuery(item, queryWords)) {
      byId.set(item.id, item);
    }
  }

  // 2. Query Express server directory (merges any server-hosted vaults)
  try {
    const res = await fetchWithTimeout(
      apiUrl(`/api/private-vaults?q=${encodeURIComponent(query.trim())}`),
      { method: 'GET' },
      3500
    );
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.vaults)) {
        for (const item of data.vaults as PrivateProjectPublicSummary[]) {
          if (item && typeof item.id === 'string') {
            const existing = byId.get(item.id);
            if (!existing || item.updatedAt > existing.updatedAt) {
              byId.set(item.id, { ...item, source: existing?.source || 'server' });
            }
          }
        }
      }
    }
  } catch {
    // Offline fallback handled by Firestore / local device records
  }

  // 3. Merge device disk / IndexedDB + local encrypted vault summaries matching query
  const deviceRecords = await syncPrivateVaultsFromDevice();
  const cachedRecords = loadLocalPrivateVaults();
  const mergedLocal = new Map<string, PrivateProjectVaultRecord>();
  for (const rec of cachedRecords) mergedLocal.set(rec.id, rec);
  for (const rec of deviceRecords) {
    const prev = mergedLocal.get(rec.id);
    if (!prev || rec.updatedAt >= prev.updatedAt) {
      mergedLocal.set(rec.id, rec);
    }
  }

  for (const rec of mergedLocal.values()) {
    const summary = toPublicVaultSummary(rec);
    if (!matchesSearchQuery(summary, queryWords)) continue;
    const existing = byId.get(rec.id);
    if (!existing) {
      byId.set(rec.id, { ...summary, source: summary.source || 'local' });
    } else if (rec.pendingCloudSync && rec.updatedAt > existing.updatedAt) {
      byId.set(rec.id, { ...summary, source: existing.source || summary.source || 'local' });
    }
  }

  return Array.from(byId.values()).sort((a, b) => b.updatedAt - a.updatedAt);
}

async function writeCreatorAccessToFirestore(params: {
  vaultId: string;
  ownerUid?: string;
  dekBase64: string;
}): Promise<boolean> {
  await auth.authStateReady().catch(() => {});
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) {
    return false;
  }

  const vaultPath = `${FIRESTORE_COLLECTION}/${params.vaultId}`;
  const vaultRef = doc(db, FIRESTORE_COLLECTION, params.vaultId);
  let vaultExists = false;
  let parentOwnerUid: string | null = null;
  try {
    const parentSnap = await getDoc(vaultRef);
    vaultExists = parentSnap.exists();
    const rawOwner = parentSnap.data()?.ownerUid;
    parentOwnerUid = typeof rawOwner === 'string' && rawOwner ? rawOwner : null;
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      handleFirestoreError(err, OperationType.GET, vaultPath);
    }
    return false;
  }

  if (
    !canWriteCreatorEscrow({
      userUid: currentUser.uid,
      userEmail: currentUser.email,
      userEmailVerified: currentUser.emailVerified,
      vaultExistsInCloud: vaultExists,
      parentOwnerUid,
      dekBase64: params.dekBase64,
    })
  ) {
    return false;
  }

  const accessPath = `${FIRESTORE_COLLECTION}/${params.vaultId}/creator_access/key`;
  try {
    await setDoc(doc(db, FIRESTORE_COLLECTION, params.vaultId, 'creator_access', 'key'), {
      vaultId: params.vaultId,
      ownerUid: parentOwnerUid,
      dekBase64: params.dekBase64,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, accessPath);
  }
}

async function writeVaultToFirestore(params: {
  vaultId: string;
  publicName: string;
  ownerAlias?: string;
  ownerUid: string;
  mode: 'animation' | 'drawing';
  width: number;
  height: number;
  fps: number;
  frameCount: number;
  layerCount: number;
  authSalt: string;
  cryptoPayload: PrivateVaultCryptoPayload;
  dekBase64?: string;
}): Promise<void> {
  await auth.authStateReady().catch(() => {});
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) {
    throw new Error('Inicia sesión con tu cuenta Google verificada para guardar en la nube.');
  }

  const chunks = splitCiphertextIntoChunks(params.cryptoPayload.ciphertextBase64);
  const publicNameNormalized =
    (normalizeVaultSearchText(params.publicName) || 'proyecto').slice(0, 80);
  const searchTokens = buildSearchTokens(params.publicName, params.ownerAlias);

  const vaultPath = `${FIRESTORE_COLLECTION}/${params.vaultId}`;
  const vaultRef = doc(db, FIRESTORE_COLLECTION, params.vaultId);

  let existingSnapData: Record<string, any> | null = null;
  try {
    const existingSnap = await getDoc(vaultRef);
    if (existingSnap.exists()) {
      existingSnapData = existingSnap.data();
    }
  } catch {
    // Doc doesn't exist or unreadable; fall through to create attempt
  }

  if (existingSnapData) {
    const existingOwnerUid = String(existingSnapData.ownerUid || '');
    if (!isCreatorUser(currentUser) && existingOwnerUid !== currentUser.uid) {
      throw new Error('Solo el creador o el dueño original pueden actualizar este proyecto en la nube.');
    }
    const updateFields: Record<string, any> = {
      publicName: params.publicName.slice(0, 80),
      publicNameNormalized,
      isSearchable: true,
      mode: params.mode,
      width: params.width,
      height: params.height,
      fps: params.fps,
      frameCount: params.frameCount,
      layerCount: params.layerCount,
      authSalt: params.authSalt,
      iterations: params.cryptoPayload.iterations,
      saltBase64: params.cryptoPayload.saltBase64,
      ivBase64: params.cryptoPayload.ivBase64,
      chunkCount: chunks.length,
      searchTokens,
      updatedAt: serverTimestamp(),
    };
    if (typeof params.ownerAlias === 'string') {
      updateFields.ownerAlias = params.ownerAlias.slice(0, 50);
    }
    if (params.cryptoPayload.wrappedDek) {
      updateFields.wrappedDek = params.cryptoPayload.wrappedDek;
      updateFields.keyVersion = params.cryptoPayload.keyVersion || 2;
    }
    try {
      await commitFirestoreVaultChunksAndKey({
        vaultId: params.vaultId,
        docOwnerUid: existingOwnerUid,
        updateFields,
        chunks,
        dekBase64: params.dekBase64,
      });
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        handleFirestoreError(err, OperationType.UPDATE, vaultPath);
      }
      throw err;
    }
    invalidateCloudVaultDirectoryCache();
    return;
  }

  const vaultDocData: Record<string, any> = {
    id: params.vaultId,
    publicName: params.publicName.slice(0, 80),
    publicNameNormalized,
    ownerUid: currentUser.uid,
    isSearchable: true,
    mode: params.mode,
    width: params.width,
    height: params.height,
    fps: params.fps,
    frameCount: params.frameCount,
    layerCount: params.layerCount,
    authSalt: params.authSalt,
    algorithm: params.cryptoPayload.algorithm,
    kdf: params.cryptoPayload.kdf,
    iterations: params.cryptoPayload.iterations,
    saltBase64: params.cryptoPayload.saltBase64,
    ivBase64: params.cryptoPayload.ivBase64,
    chunkCount: chunks.length,
    searchTokens,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (params.ownerAlias) {
    vaultDocData.ownerAlias = params.ownerAlias.slice(0, 50);
  }
  if (params.cryptoPayload.wrappedDek) {
    vaultDocData.wrappedDek = params.cryptoPayload.wrappedDek;
  }
  if (params.cryptoPayload.keyVersion) {
    vaultDocData.keyVersion = params.cryptoPayload.keyVersion;
  }

  try {
    await setDoc(vaultRef, vaultDocData);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, vaultPath);
  }

  const chunksPath = `${vaultPath}/chunks`;
  try {
    const batch = writeBatch(db);
    chunks.forEach((chunkData, idx) => {
      const chunkRef = doc(db, FIRESTORE_COLLECTION, params.vaultId, 'chunks', String(idx));
      batch.set(chunkRef, {
        vaultId: params.vaultId,
        chunkIndex: idx,
        ownerUid: currentUser.uid,
        data: chunkData,
        createdAt: serverTimestamp(),
      });
    });
    if (
      params.dekBase64 &&
      params.dekBase64.length >= 16 &&
      params.dekBase64.length <= 256
    ) {
      const accessRef = doc(db, FIRESTORE_COLLECTION, params.vaultId, 'creator_access', 'key');
      batch.set(accessRef, {
        vaultId: params.vaultId,
        ownerUid: currentUser.uid,
        dekBase64: params.dekBase64,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    // Rollback parent document so no half-written orphan vault remains
    await Promise.all([
      ...chunks.map((_, idx) =>
        deleteDoc(doc(db, FIRESTORE_COLLECTION, params.vaultId, 'chunks', String(idx))).catch(() => {})
      ),
      deleteDoc(doc(db, FIRESTORE_COLLECTION, params.vaultId, 'creator_access', 'key')).catch(() => {}),
    ]);
    await deleteDoc(vaultRef).catch(() => {});
    handleFirestoreError(err, OperationType.CREATE, chunksPath);
  }

  invalidateCloudVaultDirectoryCache();
}

export async function createPrivateVault(params: {
  publicName: string;
  ownerAlias?: string;
  password: string;
  project: Project;
}): Promise<{
  summary: PrivateProjectPublicSummary;
  session: UnlockedPrivateSession;
}> {
  const cleanPublicName = params.publicName.trim().slice(0, 80);
  const cleanOwnerAlias = params.ownerAlias?.trim().slice(0, 50) || undefined;
  if (!cleanPublicName) {
    throw new Error('Escribe un nombre público para poder buscar este proyecto.');
  }
  if (!params.password || params.password.length < 4) {
    throw new Error('La contraseña debe tener al menos 4 caracteres.');
  }

  const normalizedProject: Project = {
    ...params.project,
    name: cleanPublicName,
    updatedAt: Date.now(),
  };

  const { cryptoPayload, authSalt, authProof, localAuthHash, dekBase64 } =
    await encryptProjectWithPassword(normalizedProject, params.password);

  const clientId = `pv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const mode: 'animation' | 'drawing' =
    normalizedProject.mode === 'drawing' ? 'drawing' : 'animation';
  const currentUser = auth.currentUser;
  const ownerDeviceHash = await getDeviceOwnerHash();

  rememberOwnedVaultId(clientId);

  let uploadedToCloud = false;
  let uploadedToServer = false;
  let cloudError: string | null = null;

  let finalSummary: PrivateProjectPublicSummary = {
    id: clientId,
    publicName: cleanPublicName,
    ownerAlias: cleanOwnerAlias,
    ownerUid: currentUser?.uid,
    mode,
    width: normalizedProject.width,
    height: normalizedProject.height,
    fps: normalizedProject.fps,
    frameCount: normalizedProject.frames.length,
    layerCount: normalizedProject.layers.length,
    authSalt,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    chunkCount: Math.max(1, Math.ceil(cryptoPayload.ciphertextBase64.length / CHUNK_CHAR_LIMIT)),
    algorithm: cryptoPayload.algorithm,
    kdf: cryptoPayload.kdf,
    iterations: cryptoPayload.iterations,
    saltBase64: cryptoPayload.saltBase64,
    ivBase64: cryptoPayload.ivBase64,
    wrappedDek: cryptoPayload.wrappedDek,
    keyVersion: cryptoPayload.keyVersion,
    source: 'local',
  };

  // 1. Primary shared persistence: Firebase Firestore
  if (currentUser && currentUser.emailVerified) {
    try {
      await writeVaultToFirestore({
        vaultId: clientId,
        publicName: cleanPublicName,
        ownerAlias: cleanOwnerAlias,
        ownerUid: currentUser.uid,
        mode,
        width: normalizedProject.width,
        height: normalizedProject.height,
        fps: normalizedProject.fps,
        frameCount: normalizedProject.frames.length,
        layerCount: normalizedProject.layers.length,
        authSalt,
        cryptoPayload,
        dekBase64,
      });
      uploadedToCloud = true;
      finalSummary.source = 'cloud';
    } catch (err: any) {
      cloudError = err?.message || 'Error al guardar en Firestore.';
    }
  }

  // 2. Secondary backend API persistence
  const requestBody = {
    id: clientId,
    publicName: cleanPublicName,
    ownerAlias: cleanOwnerAlias,
    ownerUid: currentUser?.uid,
    ownerDeviceHash: ownerDeviceHash || undefined,
    creatorDekBase64: dekBase64,
    mode,
    width: normalizedProject.width,
    height: normalizedProject.height,
    fps: normalizedProject.fps,
    frameCount: normalizedProject.frames.length,
    layerCount: normalizedProject.layers.length,
    authSalt,
    authProof,
    crypto: cryptoPayload,
  };

  try {
    const headers = await buildPrivilegedHeaders();
    const res = await fetch(apiUrl('/api/private-vaults'), {
      method: 'POST',
      headers,
      body: JSON.stringify(requestBody),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.summary?.id) {
        uploadedToServer = true;
        if (!uploadedToCloud) {
          finalSummary = { ...data.summary, source: 'server' };
        }
      }
    } else if (!uploadedToCloud) {
      const errData = await res.json().catch(() => null);
      if (errData?.error) {
        cloudError = errData.error;
      } else if (res.status === 413) {
        cloudError = 'El proyecto supera el límite permitido por el servidor.';
      }
    }
  } catch {
    // Server offline
  }

  if (!uploadedToCloud && !uploadedToServer) {
    throw new Error(
      cloudError ||
        'No se pudo publicar el proyecto en la nube buscable. Conecta tu cuenta Google o verifica tu conexión antes de crearlo para que tus amigos puedan encontrarlo.'
    );
  }

  const encryptedRecord: PrivateProjectVaultRecord = {
    ...finalSummary,
    crypto: cryptoPayload,
    localAuthHash,
    dekBase64,
    createdByMe: true,
  };
  upsertLocalPrivateVault(encryptedRecord);

  return {
    summary: finalSummary,
    session: {
      vaultId: finalSummary.id,
      publicName: finalSummary.publicName,
      ownerAlias: finalSummary.ownerAlias,
      ownerUid: finalSummary.ownerUid,
      password: params.password,
      authSalt,
      authProof,
      dekBase64,
      wrappedDek: cryptoPayload.wrappedDek,
      saltBase64: cryptoPayload.saltBase64,
      iterations: cryptoPayload.iterations,
      keyVersion: cryptoPayload.keyVersion,
      createdByMe: true,
      openedByCreator: isCreatorUser(currentUser),
      project: normalizedProject,
    },
  };
}

export async function syncLocalVaultToCloud(
  summary: PrivateProjectPublicSummary
): Promise<PrivateProjectPublicSummary> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) {
    throw new Error('Inicia sesión con Google primero para subir este proyecto a la nube buscable.');
  }

  const deviceRecords = await syncPrivateVaultsFromDevice();
  let localRec: PrivateProjectVaultRecord | undefined =
    deviceRecords.find((r) => r.id === summary.id) ||
    loadLocalPrivateVaults().find((r) => r.id === summary.id);

  if (!localRec || !localRec.crypto) {
    const serverPriv = await fetchPrivilegedVaultFromServer(summary.id);
    if (serverPriv?.crypto) {
      localRec = {
        ...serverPriv.summary,
        crypto: serverPriv.crypto,
        dekBase64: serverPriv.dekBase64 || undefined,
      };
    }
  }

  if (!localRec || !localRec.crypto) {
    throw new Error('No se encontró el paquete cifrado local ni en el servidor para subirlo a la nube.');
  }

  await writeVaultToFirestore({
    vaultId: localRec.id,
    publicName: localRec.publicName,
    ownerAlias: localRec.ownerAlias,
    ownerUid: currentUser.uid,
    mode: localRec.mode === 'drawing' ? 'drawing' : 'animation',
    width: localRec.width,
    height: localRec.height,
    fps: localRec.fps,
    frameCount: localRec.frameCount,
    layerCount: localRec.layerCount,
    authSalt: localRec.authSalt,
    cryptoPayload: localRec.crypto,
    dekBase64: localRec.dekBase64,
  });

  rememberOwnedVaultId(localRec.id);

  const updated: PrivateProjectVaultRecord = {
    ...localRec,
    ownerUid: currentUser.uid,
    source: 'cloud',
    createdByMe: true,
    pendingCloudSync: false,
    updatedAt: Date.now(),
  };
  await upsertLocalPrivateVaultAsync(updated);
  return toPublicVaultSummary(updated);
}

async function fetchEncryptedPayloadFromFirestore(
  summary: PrivateProjectPublicSummary
): Promise<{ crypto: PrivateVaultCryptoPayload; summary: PrivateProjectPublicSummary } | null> {
  const vaultPath = `${FIRESTORE_COLLECTION}/${summary.id}`;
  try {
    const vaultSnap = await getDoc(doc(db, FIRESTORE_COLLECTION, summary.id));
    if (!vaultSnap.exists()) return null;
    const vaultData = vaultSnap.data();
    const resolvedSummary = docToSummary(vaultData);

    const chunksQuery = fsQuery(
      collection(db, FIRESTORE_COLLECTION, summary.id, 'chunks'),
      where('vaultId', '==', summary.id),
      limit(MAX_CHUNKS)
    );
    const chunkSnap = await getDocs(chunksQuery);
    const chunkList: { chunkIndex: number; data: string }[] = [];
    chunkSnap.forEach((cDoc) => {
      const cData = cDoc.data();
      if (typeof cData?.data === 'string') {
        chunkList.push({
          chunkIndex: Number(cData.chunkIndex) || 0,
          data: cData.data,
        });
      }
    });
    if (chunkList.length === 0) return null;

    chunkList.sort((a, b) => a.chunkIndex - b.chunkIndex);
    const ciphertextBase64 = chunkList.map((c) => c.data).join('');

    const cryptoPayload: PrivateVaultCryptoPayload = {
      algorithm: 'AES-GCM',
      kdf: 'PBKDF2-SHA256',
      iterations: resolvedSummary.iterations || 150000,
      saltBase64: resolvedSummary.saltBase64 || 'c2FsdDEyMzQ1Njc4',
      ivBase64: resolvedSummary.ivBase64 || 'aXYxMjM0NTY3OA==',
      ciphertextBase64,
      ...(resolvedSummary.wrappedDek ? { wrappedDek: resolvedSummary.wrappedDek } : {}),
      ...(resolvedSummary.keyVersion ? { keyVersion: resolvedSummary.keyVersion } : {}),
    };

    if (!cryptoPayload.ciphertextBase64) {
      return null;
    }

    return { crypto: cryptoPayload, summary: resolvedSummary };
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      handleFirestoreError(err, OperationType.GET, vaultPath);
    }
    return null;
  }
}

export async function reloadVaultProjectFromCloud(
  session: UnlockedPrivateSession
): Promise<{ project: Project; updatedAtMs: number } | null> {
  if (!session.vaultId) return null;
  const stub: PrivateProjectPublicSummary = {
    id: session.vaultId,
    publicName: session.publicName,
    ownerAlias: session.ownerAlias,
    ownerUid: session.ownerUid,
    mode: session.project.mode || 'animation',
    width: session.project.width,
    height: session.project.height,
    fps: session.project.fps,
    frameCount: session.project.frames.length,
    layerCount: session.project.layers.length,
    authSalt: session.authSalt,
    wrappedDek: session.wrappedDek,
    saltBase64: session.saltBase64,
    iterations: session.iterations,
    keyVersion: session.keyVersion,
    updatedAt: session.project.updatedAt,
    createdAt: session.project.updatedAt,
    source: 'cloud',
  };
  const fetched = await fetchEncryptedPayloadFromFirestore(stub);
  if (!fetched) return null;
  let decrypted: Project | null = null;
  if (session.dekBase64 && fetched.crypto.keyVersion !== 1) {
    try {
      decrypted = await decryptProjectWithDek(
        fetched.crypto.ciphertextBase64,
        fetched.crypto.ivBase64,
        session.dekBase64
      );
    } catch {
      decrypted = null;
    }
  }
  if (!decrypted && session.password) {
    const res = await decryptProjectAndDekWithPassword(fetched.crypto, session.password);
    decrypted = res.project;
  }
  if (!decrypted) return null;
  return {
    project: {
      ...decrypted,
      name: fetched.summary.publicName || decrypted.name,
    },
    updatedAtMs: fetched.summary.updatedAt || Date.now(),
  };
}

async function fetchCreatorAccessDekFromFirestore(
  vaultId: string,
  knownParentOwnerUid?: string | null,
  knownVaultExists?: boolean
): Promise<EscrowLookupResult> {
  await auth.authStateReady().catch(() => {});
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) {
    return { ok: true, dekBase64: null };
  }

  let vaultExists = Boolean(knownVaultExists);
  let parentOwnerUid =
    typeof knownParentOwnerUid === 'string' && knownParentOwnerUid ? knownParentOwnerUid : null;

  if (!isCreatorUser(currentUser) && (!vaultExists || !parentOwnerUid)) {
    const vaultPath = `${FIRESTORE_COLLECTION}/${vaultId}`;
    try {
      const parentSnap = await getDoc(doc(db, FIRESTORE_COLLECTION, vaultId));
      vaultExists = parentSnap.exists();
      const rawOwner = parentSnap.data()?.ownerUid;
      parentOwnerUid = typeof rawOwner === 'string' && rawOwner ? rawOwner : null;
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        handleFirestoreError(err, OperationType.GET, vaultPath);
      }
      return { ok: false, dekBase64: null };
    }
  }

  if (
    !canAccessCreatorEscrow({
      userUid: currentUser.uid,
      userEmail: currentUser.email,
      userEmailVerified: currentUser.emailVerified,
      vaultExistsInCloud: vaultExists,
      parentOwnerUid,
    })
  ) {
    return { ok: true, dekBase64: null };
  }

  const accessPath = `${FIRESTORE_COLLECTION}/${vaultId}/creator_access/key`;
  try {
    const snap = await getDoc(doc(db, FIRESTORE_COLLECTION, vaultId, 'creator_access', 'key'));
    if (!snap.exists()) return { ok: true, dekBase64: null };
    const data = snap.data();
    const dekBase64 =
      typeof data?.dekBase64 === 'string' && data.dekBase64.length >= 16
        ? data.dekBase64
        : null;
    return { ok: true, dekBase64 };
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      handleFirestoreError(err, OperationType.GET, accessPath);
    }
    return { ok: false, dekBase64: null };
  }
}

async function fetchServerVaultSummary(
  vaultId: string
): Promise<PrivateProjectPublicSummary | null> {
  try {
    const res = await fetchWithTimeout(
      apiUrl(`/api/private-vaults/${encodeURIComponent(vaultId)}`),
      { method: 'GET' },
      3500
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data?.summary?.id ? { ...data.summary, source: 'server' } : null;
  } catch {
    return null;
  }
}

async function fetchPrivilegedVaultFromServer(vaultId: string): Promise<{
  summary: PrivateProjectPublicSummary;
  crypto: PrivateVaultCryptoPayload;
  dekBase64: string | null;
} | null> {
  try {
    const headers = await buildPrivilegedHeaders();
    const res = await fetchWithTimeout(
      apiUrl(`/api/private-vaults/${encodeURIComponent(vaultId)}/privileged-unlock`),
      {
        method: 'POST',
        headers,
      },
      6000
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.crypto) return null;
    return {
      summary: { ...data.summary, source: 'server' },
      crypto: data.crypto,
      dekBase64: typeof data.dekBase64 === 'string' ? data.dekBase64 : null,
    };
  } catch {
    return null;
  }
}

async function commitFirestoreVaultChunksAndKey(params: {
  vaultId: string;
  docOwnerUid: string;
  updateFields: Record<string, any>;
  chunks: string[];
  dekBase64?: string | null;
}): Promise<void> {
  const vaultRef = doc(db, FIRESTORE_COLLECTION, params.vaultId);
  const existingChunksSnap = await getDocs(
    fsQuery(
      collection(db, FIRESTORE_COLLECTION, params.vaultId, 'chunks'),
      where('vaultId', '==', params.vaultId),
      limit(MAX_CHUNKS)
    )
  );
  const existingChunkIds = new Set<string>();
  existingChunksSnap.forEach((cDoc) => existingChunkIds.add(cDoc.id));

  const batch = writeBatch(db);
  batch.update(vaultRef, params.updateFields);

  params.chunks.forEach((chunkData, idx) => {
    const idStr = String(idx);
    const chunkRef = doc(db, FIRESTORE_COLLECTION, params.vaultId, 'chunks', idStr);
    if (existingChunkIds.has(idStr)) {
      batch.update(chunkRef, { data: chunkData });
    } else {
      batch.set(chunkRef, {
        vaultId: params.vaultId,
        chunkIndex: idx,
        ownerUid: params.docOwnerUid,
        data: chunkData,
        createdAt: serverTimestamp(),
      });
    }
  });

  existingChunksSnap.forEach((cDoc) => {
    const idx = Number(cDoc.id);
    if (!Number.isInteger(idx) || idx < 0 || idx >= params.chunks.length) {
      batch.delete(cDoc.ref);
    }
  });

  if (
    params.dekBase64 &&
    params.dekBase64.length >= 16 &&
    params.dekBase64.length <= 256 &&
    params.docOwnerUid.length >= 1
  ) {
    const accessRef = doc(db, FIRESTORE_COLLECTION, params.vaultId, 'creator_access', 'key');
    batch.set(accessRef, {
      vaultId: params.vaultId,
      ownerUid: params.docOwnerUid,
      dekBase64: params.dekBase64,
      updatedAt: serverTimestamp(),
    });
  }

  await batch.commit();
}

async function migrateLegacyVaultToV2(params: {
  summary: PrivateProjectPublicSummary;
  project: Project;
  password: string;
}): Promise<{
  summary: PrivateProjectPublicSummary;
  crypto: PrivateVaultCryptoPayload;
  dekBase64: string;
  authSalt: string;
  authProof: string;
  localAuthHash: string;
}> {
  const { cryptoPayload, authSalt, authProof, localAuthHash, dekBase64 } =
    await encryptProjectWithPassword(params.project, params.password, params.summary.authSalt);

  const currentUser = auth.currentUser;
  const effectiveOwnerUid = params.summary.ownerUid || currentUser?.uid || '';

  if (
    currentUser &&
    currentUser.emailVerified &&
    effectiveOwnerUid &&
    (effectiveOwnerUid === currentUser.uid || isCreatorUser(currentUser))
  ) {
    try {
      const vaultRef = doc(db, FIRESTORE_COLLECTION, params.summary.id);
      const snap = await getDoc(vaultRef);
      if (snap.exists()) {
        const docOwnerUid = String(snap.data()?.ownerUid || effectiveOwnerUid);
        const chunks = splitCiphertextIntoChunks(cryptoPayload.ciphertextBase64);

        await commitFirestoreVaultChunksAndKey({
          vaultId: params.summary.id,
          docOwnerUid,
          chunks,
          dekBase64,
          updateFields: {
            authSalt,
            iterations: cryptoPayload.iterations,
            saltBase64: cryptoPayload.saltBase64,
            ivBase64: cryptoPayload.ivBase64,
            wrappedDek: cryptoPayload.wrappedDek,
            keyVersion: 2,
            chunkCount: chunks.length,
            updatedAt: serverTimestamp(),
          },
        });
      }
    } catch {
      // Best-effort upgrade; do not block unlocking if offline
    }
  }

  try {
    const headers = await buildPrivilegedHeaders();
    await fetchWithTimeout(
      apiUrl(`/api/private-vaults/${encodeURIComponent(params.summary.id)}`),
      {
        method: 'PUT',
        headers: {
          ...headers,
          Authorization: `Bearer ${authProof}`,
        },
        body: JSON.stringify({
          newAuthSalt: authSalt,
          newAuthProof: authProof,
          iterations: cryptoPayload.iterations,
          saltBase64: cryptoPayload.saltBase64,
          wrappedDek: cryptoPayload.wrappedDek,
          keyVersion: 2,
          creatorDekBase64: dekBase64,
          crypto: cryptoPayload,
        }),
      },
      6000
    );
  } catch {
    // ignore server unavailability
  }

  invalidateCloudVaultDirectoryCache();
  return {
    summary: {
      ...params.summary,
      authSalt,
      iterations: cryptoPayload.iterations,
      saltBase64: cryptoPayload.saltBase64,
      ivBase64: cryptoPayload.ivBase64,
      wrappedDek: cryptoPayload.wrappedDek,
      keyVersion: 2,
    },
    crypto: cryptoPayload,
    dekBase64,
    authSalt,
    authProof,
    localAuthHash,
  };
}

export async function unlockPrivateVault(
  summary: PrivateProjectPublicSummary,
  password: string
): Promise<UnlockedPrivateSession> {
  if (!password) {
    throw new Error('Ingresa la contraseña del proyecto remoto cifrado.');
  }

  let encryptedCrypto: PrivateVaultCryptoPayload | null = null;
  let resolvedSummary = summary;
  let remoteHandled = false;

  const deviceRecords = await syncPrivateVaultsFromDevice();
  const localRec =
    deviceRecords.find((r) => r.id === summary.id) ||
    loadLocalPrivateVaults().find((r) => r.id === summary.id) ||
    null;

  // 1. Try Firestore cloud vault first when cloud-sourced or user is verified
  await auth.authStateReady().catch(() => {});
  const initialUser = auth.currentUser;
  const shouldProbeCloud = shouldProbeFirestoreForVaultRead({
    source: summary.source,
    userEmailVerified: initialUser?.emailVerified,
  });
  const cloudResult = shouldProbeCloud
    ? await fetchEncryptedPayloadFromFirestore(summary).catch(() => null)
    : null;
  if (cloudResult) {
    encryptedCrypto = cloudResult.crypto;
    resolvedSummary = cloudResult.summary;
    remoteHandled = true;
  }

  // 2. Fallback to Express server endpoint (with stale authSalt refresh retry on 401)
  let usedServerAuthSalt = resolvedSummary.authSalt || summary.authSalt;
  let computedAuthProof = await deriveAuthProof(password, usedServerAuthSalt);

  if (!remoteHandled) {
    try {
      const attemptUnlock = async (proof: string) =>
        fetchWithTimeout(
          apiUrl(`/api/private-vaults/${encodeURIComponent(summary.id)}/unlock`),
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ authProof: proof }),
          },
          6000
        );

      let res = await attemptUnlock(computedAuthProof);
      if (res.status === 401) {
        const freshSummary = await fetchServerVaultSummary(summary.id);
        if (freshSummary?.authSalt && freshSummary.authSalt !== usedServerAuthSalt) {
          usedServerAuthSalt = freshSummary.authSalt;
          computedAuthProof = await deriveAuthProof(password, usedServerAuthSalt);
          resolvedSummary = { ...resolvedSummary, ...freshSummary, source: 'server' };
          res = await attemptUnlock(computedAuthProof);
        }
      }

      if (res.ok) {
        const data = await res.json();
        if (data?.crypto) {
          encryptedCrypto = data.crypto;
          if (data?.summary) resolvedSummary = { ...data.summary, source: 'server' };
          remoteHandled = true;
        }
      } else if (res.status === 401 || res.status === 429) {
        const errData = await res.json().catch(() => null);
        throw new Error(
          errData?.error || 'Contraseña incorrecta. No se pudo abrir el proyecto remoto cifrado.'
        );
      }
    } catch (err: any) {
      if (
        err?.message &&
        (err.message.includes('Contraseña incorrecta') ||
          err.message.includes('Demasiados intentos') ||
          err.message.includes('Acceso denegado'))
      ) {
        throw err;
      }
    }
  }

  // Prefer newer unsynced local encrypted edits only when local password verification succeeds
  if (
    localRec &&
    localRec.pendingCloudSync &&
    localRec.updatedAt > (resolvedSummary.updatedAt || 0)
  ) {
    const localProof =
      localRec.authSalt === usedServerAuthSalt
        ? computedAuthProof
        : await deriveAuthProof(password, localRec.authSalt);
    let localMatches = true;
    if (localRec.localAuthHash) {
      const candidateHash = await sha256Base64(`local-verify:${localRec.authSalt}:${localProof}`);
      localMatches = candidateHash === localRec.localAuthHash;
    }
    if (localMatches) {
      encryptedCrypto = localRec.crypto;
      resolvedSummary = {
        ...toPublicVaultSummary(localRec),
        source: resolvedSummary.source || localRec.source || 'local',
      };
      usedServerAuthSalt = localRec.authSalt;
      computedAuthProof = localProof;
      remoteHandled = true;
    }
  }

  // 3. Fallback to encrypted local/device vault if offline
  if (!remoteHandled) {
    if (!localRec) {
      throw new Error('No se encontró el archivo cifrado de este proyecto remoto cifrado.');
    }
    const localProof =
      localRec.authSalt === usedServerAuthSalt
        ? computedAuthProof
        : await deriveAuthProof(password, localRec.authSalt);
    if (localRec.localAuthHash) {
      const candidateHash = await sha256Base64(`local-verify:${localRec.authSalt}:${localProof}`);
      if (candidateHash !== localRec.localAuthHash) {
        throw new Error('Contraseña incorrecta. Acceso denegado.');
      }
    }
    encryptedCrypto = localRec.crypto;
    resolvedSummary = toPublicVaultSummary(localRec);
    usedServerAuthSalt = localRec.authSalt;
    computedAuthProof = localProof;
  }

  if (!encryptedCrypto) {
    throw new Error('No se pudo obtener el contenido cifrado del proyecto.');
  }

  // AES-GCM authenticated decryption verifies password strictly (supports both v1 & v2)
  const decrypted = await decryptProjectAndDekWithPassword(encryptedCrypto, password);
  const decryptedProject = decrypted.project;
  let dekBase64 = decrypted.dekBase64 || localRec?.dekBase64;
  let finalAuthSalt = resolvedSummary.authSalt || usedServerAuthSalt;
  let finalAuthProof =
    finalAuthSalt === usedServerAuthSalt
      ? computedAuthProof
      : await deriveAuthProof(password, finalAuthSalt);
  let localAuthHash = await sha256Base64(`local-verify:${finalAuthSalt}:${finalAuthProof}`);

  await auth.authStateReady().catch(() => {});
  const currentUser = auth.currentUser;
  const cloudOwnerUid = cloudResult?.summary.ownerUid || null;
  const existsInFirestore = Boolean(cloudResult);
  const canUpgradeCloudVault = canAccessCreatorEscrow({
    userUid: currentUser?.uid,
    userEmail: currentUser?.email,
    userEmailVerified: currentUser?.emailVerified,
    vaultExistsInCloud: existsInFirestore || resolvedSummary.source === 'cloud',
    parentOwnerUid: cloudOwnerUid || resolvedSummary.ownerUid || currentUser?.uid || null,
  });

  // Auto-upgrade legacy v1 vault or ensure creator_access/key exists when opened by authorized creator/owner
  if (!dekBase64 && canUpgradeCloudVault) {
    const migrated = await migrateLegacyVaultToV2({
      summary: resolvedSummary,
      project: decryptedProject,
      password,
    });
    resolvedSummary = migrated.summary;
    encryptedCrypto = migrated.crypto;
    dekBase64 = migrated.dekBase64;
    finalAuthSalt = migrated.authSalt;
    finalAuthProof = migrated.authProof;
    localAuthHash = migrated.localAuthHash;
  } else if (
    dekBase64 &&
    currentUser?.emailVerified &&
    existsInFirestore &&
    cloudOwnerUid &&
    canAccessCreatorEscrow({
      userUid: currentUser.uid,
      userEmail: currentUser.email,
      userEmailVerified: currentUser.emailVerified,
      vaultExistsInCloud: true,
      parentOwnerUid: cloudOwnerUid,
    })
  ) {
    const keyLookup = await fetchCreatorAccessDekFromFirestore(
      resolvedSummary.id,
      cloudOwnerUid,
      true
    ).catch(() => ({ ok: false, dekBase64: null }));
    if (
      shouldBackfillCreatorEscrow(keyLookup, {
        userUid: currentUser.uid,
        userEmail: currentUser.email,
        userEmailVerified: currentUser.emailVerified,
        vaultExistsInCloud: true,
        parentOwnerUid: cloudOwnerUid,
        dekBase64,
      })
    ) {
      await writeCreatorAccessToFirestore({
        vaultId: resolvedSummary.id,
        ownerUid: cloudOwnerUid,
        dekBase64,
      }).catch(() => {});
    }
  }

  await upsertLocalPrivateVaultAsync({
    ...resolvedSummary,
    crypto: encryptedCrypto,
    localAuthHash,
    dekBase64,
    createdByMe: localRec?.createdByMe ?? isVaultOwnedByCurrentUser(resolvedSummary, currentUser),
    pendingCloudSync: Boolean(localRec?.pendingCloudSync && resolvedSummary.source !== 'cloud'),
  });

  const syncedProject: Project = {
    ...decryptedProject,
    name: resolvedSummary.publicName || decryptedProject.name,
  };

  return {
    vaultId: resolvedSummary.id,
    publicName: resolvedSummary.publicName,
    ownerAlias: resolvedSummary.ownerAlias,
    ownerUid: resolvedSummary.ownerUid,
    password,
    authSalt: finalAuthSalt,
    authProof: finalAuthProof,
    dekBase64,
    wrappedDek: encryptedCrypto.wrappedDek || resolvedSummary.wrappedDek,
    saltBase64: encryptedCrypto.saltBase64,
    iterations: encryptedCrypto.iterations,
    keyVersion: encryptedCrypto.keyVersion || resolvedSummary.keyVersion || (dekBase64 ? 2 : 1),
    createdByMe: localRec?.createdByMe ?? isVaultOwnedByCurrentUser(resolvedSummary, currentUser),
    openedByCreator: isCreatorUser(currentUser),
    project: syncedProject,
  };
}

/**
 * Unlocks any v2 remote project WITHOUT a password when signed in as the verified JD studio creator (jonascapo283@gmail.com).
 * Guarantees existing drawings/animations are decrypted and never overwritten with blank canvases.
 */
export async function unlockPrivateVaultPrivileged(
  summary: PrivateProjectPublicSummary
): Promise<UnlockedPrivateSession> {
  await auth.authStateReady().catch(() => {});
  const currentUser = auth.currentUser;
  if (!isCreatorUser(currentUser)) {
    throw new Error('Solo la cuenta creadora verificada puede abrir proyectos remotos sin contraseña.');
  }

  const deviceRecords = await syncPrivateVaultsFromDevice();
  const localRec =
    deviceRecords.find((r) => r.id === summary.id) ||
    loadLocalPrivateVaults().find((r) => r.id === summary.id) ||
    null;

  let cloudPermissionError: Error | null = null;
  const cloudResult = await fetchEncryptedPayloadFromFirestore(summary).catch((err) => {
    cloudPermissionError = err instanceof Error ? err : new Error(String(err));
    return null;
  });

  let fsDekLookup: EscrowLookupResult = { ok: false, dekBase64: null };
  if (cloudResult) {
    try {
      fsDekLookup = await fetchCreatorAccessDekFromFirestore(
        summary.id,
        cloudResult.summary.ownerUid || null,
        true
      );
    } catch (err) {
      cloudPermissionError = err instanceof Error ? err : new Error(String(err));
    }
  }
  const fsDek = fsDekLookup.dekBase64;

  const serverPriv =
    !cloudResult || !fsDek ? await fetchPrivilegedVaultFromServer(summary.id) : null;

  if (cloudPermissionError && !fsDek && !serverPriv?.dekBase64 && !localRec?.dekBase64) {
    throw cloudPermissionError;
  }

  const candidateSources: Array<{
    source: 'cloud' | 'server' | 'local';
    summary: PrivateProjectPublicSummary;
    crypto: PrivateVaultCryptoPayload;
  }> = [];

  if (
    localRec?.crypto &&
    localRec.pendingCloudSync &&
    localRec.updatedAt > (cloudResult?.summary.updatedAt || 0)
  ) {
    candidateSources.push({
      source: 'local',
      summary: toPublicVaultSummary(localRec),
      crypto: localRec.crypto,
    });
  }
  if (cloudResult) {
    candidateSources.push({
      source: 'cloud',
      summary: cloudResult.summary,
      crypto: cloudResult.crypto,
    });
  }
  if (serverPriv?.crypto) {
    candidateSources.push({
      source: 'server',
      summary: serverPriv.summary,
      crypto: serverPriv.crypto,
    });
  }
  if (localRec?.crypto && !localRec.pendingCloudSync) {
    candidateSources.push({
      source: 'local',
      summary: toPublicVaultSummary(localRec),
      crypto: localRec.crypto,
    });
  }

  if (candidateSources.length === 0) {
    throw new Error('No se encontró el paquete cifrado de este proyecto remoto.');
  }

  const candidateDeks = Array.from(
    new Set(
      [fsDek, serverPriv?.dekBase64, localRec?.dekBase64].filter(
        (d): d is string => typeof d === 'string' && d.length >= 16
      )
    )
  );

  if (candidateDeks.length === 0) {
    throw new Error(LEGACY_VAULT_NEEDS_MIGRATION);
  }

  let matchedSource = candidateSources[0];
  let matchedDek = candidateDeks[0];
  let decryptedProject: Project | null = null;
  let lastDecryptError: Error | null = null;

  for (const src of candidateSources) {
    for (const dek of candidateDeks) {
      try {
        decryptedProject = await decryptProjectWithDek(
          src.crypto.ciphertextBase64,
          src.crypto.ivBase64,
          dek
        );
        matchedSource = src;
        matchedDek = dek;
        break;
      } catch (err) {
        lastDecryptError = err instanceof Error ? err : new Error(String(err));
      }
    }
    if (decryptedProject) break;
  }

  if (!decryptedProject) {
    // All candidate DEKs failed to decrypt any candidate ciphertext -> legacy password required rather than overwriting artwork
    throw lastDecryptError || new Error(LEGACY_VAULT_NEEDS_MIGRATION);
  }

  const resolvedSummary = matchedSource.summary;
  const encryptedCrypto = matchedSource.crypto;

  // Auto-heal creator_access/key in Firestore when DEK was recovered from server/local
  const activeUser = auth.currentUser;
  const cloudOwnerUid = cloudResult?.summary.ownerUid || null;
  if (
    shouldBackfillCreatorEscrow(fsDekLookup, {
      userUid: activeUser?.uid,
      userEmail: activeUser?.email,
      userEmailVerified: activeUser?.emailVerified,
      vaultExistsInCloud: Boolean(cloudResult),
      parentOwnerUid: cloudOwnerUid,
      dekBase64: matchedDek,
    })
  ) {
    await writeCreatorAccessToFirestore({
      vaultId: resolvedSummary.id,
      ownerUid: cloudOwnerUid!,
      dekBase64: matchedDek,
    }).catch(() => {});
  }

  await upsertLocalPrivateVaultAsync({
    ...resolvedSummary,
    crypto: encryptedCrypto,
    dekBase64: matchedDek,
    createdByMe: localRec?.createdByMe ?? isVaultOwnedByCurrentUser(resolvedSummary, currentUser),
    pendingCloudSync: Boolean(localRec?.pendingCloudSync && resolvedSummary.source !== 'cloud'),
  });

  const syncedProject: Project = {
    ...decryptedProject,
    name: resolvedSummary.publicName || decryptedProject.name,
  };

  return {
    vaultId: resolvedSummary.id,
    publicName: resolvedSummary.publicName,
    ownerAlias: resolvedSummary.ownerAlias,
    ownerUid: resolvedSummary.ownerUid,
    password: '',
    authSalt: resolvedSummary.authSalt,
    authProof: '',
    dekBase64: matchedDek,
    wrappedDek: encryptedCrypto.wrappedDek || resolvedSummary.wrappedDek,
    saltBase64: encryptedCrypto.saltBase64,
    iterations: encryptedCrypto.iterations,
    keyVersion: encryptedCrypto.keyVersion || resolvedSummary.keyVersion || 2,
    createdByMe: localRec?.createdByMe ?? isVaultOwnedByCurrentUser(resolvedSummary, currentUser),
    openedByCreator: true,
    project: syncedProject,
  };
}

export async function updatePrivateVaultContent(
  session: UnlockedPrivateSession,
  updatedProject: Project,
  options?: { networkTimeoutMs?: number }
): Promise<PrivateProjectPublicSummary> {
  const networkTimeoutMs = options?.networkTimeoutMs ?? 15000;
  const projectToPersist: Project = {
    ...updatedProject,
    updatedAt: Date.now(),
  };

  const deviceRecords = await syncPrivateVaultsFromDevice();
  const localRec =
    deviceRecords.find((r) => r.id === session.vaultId) ||
    loadLocalPrivateVaults().find((r) => r.id === session.vaultId) ||
    null;

  let cryptoPayload: PrivateVaultCryptoPayload;
  let localAuthHash: string | undefined;
  let activeDekBase64 = session.dekBase64 || localRec?.dekBase64;
  let activeWrappedDek =
    session.wrappedDek || localRec?.wrappedDek || localRec?.crypto?.wrappedDek;
  let preservedSalt =
    session.saltBase64 || localRec?.saltBase64 || localRec?.crypto?.saltBase64 || '';
  let preservedIterations =
    session.iterations || localRec?.iterations || localRec?.crypto?.iterations || 150000;

  if (activeDekBase64) {
    const encryptedData = await encryptProjectWithDek(projectToPersist, activeDekBase64);

    if ((!activeWrappedDek || !preservedSalt) && session.password) {
      const wrapInfo = await wrapDekWithPassword(
        activeDekBase64,
        session.password,
        session.authSalt
      );
      activeWrappedDek = wrapInfo.wrappedDek;
      preservedSalt = wrapInfo.saltBase64;
      preservedIterations = wrapInfo.iterations;
      localAuthHash = wrapInfo.localAuthHash;
    } else if (session.authProof && session.authSalt) {
      localAuthHash = await sha256Base64(`local-verify:${session.authSalt}:${session.authProof}`);
    } else {
      localAuthHash = localRec?.localAuthHash;
    }

    cryptoPayload = {
      algorithm: 'AES-GCM',
      kdf: 'PBKDF2-SHA256',
      iterations: preservedIterations,
      saltBase64: preservedSalt || session.authSalt || 'c2FsdDEyMzQ1Njc4',
      ivBase64: encryptedData.ivBase64,
      ciphertextBase64: encryptedData.ciphertextBase64,
      ...(activeWrappedDek ? { wrappedDek: activeWrappedDek, keyVersion: 2 } : { keyVersion: 2 }),
    };
  } else {
    const encrypted = await encryptProjectWithPassword(
      projectToPersist,
      session.password,
      session.authSalt
    );
    cryptoPayload = encrypted.cryptoPayload;
    localAuthHash = encrypted.localAuthHash;
    activeDekBase64 = encrypted.dekBase64;
    activeWrappedDek = encrypted.cryptoPayload.wrappedDek;
    preservedSalt = encrypted.cryptoPayload.saltBase64;
    preservedIterations = encrypted.cryptoPayload.iterations;
  }

  const mode: 'animation' | 'drawing' =
    projectToPersist.mode === 'drawing' ? 'drawing' : 'animation';
  const clampedWidth = Math.max(
    128,
    Math.min(4096, Math.round(Number(projectToPersist.width) || 1080))
  );
  const clampedHeight = Math.max(
    128,
    Math.min(4096, Math.round(Number(projectToPersist.height) || 1920))
  );
  const clampedFps = Math.max(1, Math.min(60, Math.round(Number(projectToPersist.fps) || 12)));
  const clampedFrameCount = Math.max(1, Math.min(5000, projectToPersist.frames.length || 1));
  const clampedLayerCount = Math.max(1, Math.min(200, projectToPersist.layers.length || 1));

  const now = Date.now();
  const currentUser = auth.currentUser;
  const preservedOwnerUid = session.ownerUid || currentUser?.uid;
  const cleanPublicName = (session.publicName || projectToPersist.name || 'Proyecto Remoto')
    .trim()
    .slice(0, 80);

  const updatedSummary: PrivateProjectPublicSummary = {
    id: session.vaultId,
    publicName: cleanPublicName,
    ownerAlias: session.ownerAlias,
    ownerUid: preservedOwnerUid,
    mode,
    width: clampedWidth,
    height: clampedHeight,
    fps: clampedFps,
    frameCount: clampedFrameCount,
    layerCount: clampedLayerCount,
    authSalt: session.authSalt,
    createdAt: localRec?.createdAt || now,
    updatedAt: now,
    chunkCount: Math.max(1, Math.ceil(cryptoPayload.ciphertextBase64.length / CHUNK_CHAR_LIMIT)),
    algorithm: cryptoPayload.algorithm,
    kdf: cryptoPayload.kdf,
    iterations: cryptoPayload.iterations,
    saltBase64: cryptoPayload.saltBase64,
    ivBase64: cryptoPayload.ivBase64,
    wrappedDek: activeWrappedDek,
    keyVersion: cryptoPayload.keyVersion,
    source: 'local',
  };

  // Mutate session snapshot in-place cleanly if new fields resolved
  session.publicName = cleanPublicName;
  session.dekBase64 = activeDekBase64;
  session.wrappedDek = activeWrappedDek;
  session.saltBase64 = cryptoPayload.saltBase64;
  session.iterations = cryptoPayload.iterations;

  // 0. Always persist encrypted copy locally first so artwork edits are never lost
  await upsertLocalPrivateVaultAsync({
    ...updatedSummary,
    crypto: cryptoPayload,
    localAuthHash,
    dekBase64: activeDekBase64,
    createdByMe: session.createdByMe,
    pendingCloudSync: true,
  });
  invalidateCloudVaultDirectoryCache();

  let syncedToCloud = false;
  let syncedToServer = false;

  // 1. Update Firestore atomically via writeBatch if signed-in owner OR verified creator
  await auth.authStateReady().catch(() => {});
  const activeCloudUser = auth.currentUser;
  if (activeCloudUser && activeCloudUser.emailVerified) {
    try {
      await withTimeout(
        (async () => {
          const vaultRef = doc(db, FIRESTORE_COLLECTION, session.vaultId);
          const snap = await getDoc(vaultRef);
          const snapData = snap.data();

          if (!snap.exists()) {
            const canCreateCloud = Boolean(
              session.createdByMe ||
                isLocallyOwnedVaultId(session.vaultId) ||
                isCreatorUser(activeCloudUser) ||
                session.ownerUid === activeCloudUser.uid
            );
            if (canCreateCloud) {
              await writeVaultToFirestore({
                vaultId: session.vaultId,
                publicName: cleanPublicName,
                ownerAlias: session.ownerAlias,
                ownerUid: activeCloudUser.uid,
                mode,
                width: clampedWidth,
                height: clampedHeight,
                fps: clampedFps,
                frameCount: clampedFrameCount,
                layerCount: clampedLayerCount,
                authSalt: session.authSalt,
                cryptoPayload,
                dekBase64: activeDekBase64,
              });
              updatedSummary.ownerUid = activeCloudUser.uid;
              syncedToCloud = true;
              updatedSummary.source = 'cloud';
            }
            return;
          }

          const canUpdateCloud =
            snapData?.ownerUid === activeCloudUser.uid || isCreatorUser(activeCloudUser);
          if (canUpdateCloud && snapData && typeof snapData.ownerUid === 'string' && snapData.ownerUid) {
            const docOwnerUid = String(snapData.ownerUid);
            const chunks = splitCiphertextIntoChunks(cryptoPayload.ciphertextBase64);
            const cloudSaltBase64 =
              typeof snapData.saltBase64 === 'string' && snapData.saltBase64.length >= 8
                ? snapData.saltBase64
                : cryptoPayload.saltBase64;
            const cloudIterations =
              typeof snapData.iterations === 'number' && snapData.iterations >= 10000
                ? snapData.iterations
                : cryptoPayload.iterations;
            const cloudWrappedDek = activeWrappedDek || snapData.wrappedDek;

            const updateFields: Record<string, any> = {
              publicName: cleanPublicName,
              publicNameNormalized:
                (normalizeVaultSearchText(cleanPublicName) || 'proyecto').slice(0, 80),
              isSearchable: true,
              mode,
              width: clampedWidth,
              height: clampedHeight,
              fps: clampedFps,
              frameCount: clampedFrameCount,
              layerCount: clampedLayerCount,
              iterations: cloudIterations,
              saltBase64: cloudSaltBase64,
              ivBase64: cryptoPayload.ivBase64,
              chunkCount: chunks.length,
              searchTokens: buildSearchTokens(
                cleanPublicName,
                session.ownerAlias || snapData.ownerAlias
              ),
              updatedAt: serverTimestamp(),
            };
            if (typeof session.ownerAlias === 'string') {
              updateFields.ownerAlias = session.ownerAlias.slice(0, 50);
            }
            if (cloudWrappedDek) {
              updateFields.wrappedDek = cloudWrappedDek;
              updateFields.keyVersion = 2;
              cryptoPayload.saltBase64 = cloudSaltBase64;
              cryptoPayload.iterations = cloudIterations;
              cryptoPayload.wrappedDek = cloudWrappedDek;
              cryptoPayload.keyVersion = 2;
              updatedSummary.saltBase64 = cloudSaltBase64;
              updatedSummary.iterations = cloudIterations;
              updatedSummary.wrappedDek = cloudWrappedDek;
              updatedSummary.keyVersion = 2;
            }

            await commitFirestoreVaultChunksAndKey({
              vaultId: session.vaultId,
              docOwnerUid,
              updateFields,
              chunks,
              dekBase64: activeDekBase64,
            });

            updatedSummary.ownerUid = docOwnerUid;
            syncedToCloud = true;
            updatedSummary.source = 'cloud';
          }
        })(),
        networkTimeoutMs,
        'firestore-vault-update'
      );
    } catch (err) {
      console.warn('Firestore vault sync skipped/deferred:', err);
    }
  }

  // 2. Update Express server vault
  try {
    const privHeaders = await buildPrivilegedHeaders();
    const res = await fetchWithTimeout(
      apiUrl(`/api/private-vaults/${encodeURIComponent(session.vaultId)}`),
      {
        method: 'PUT',
        headers: {
          ...privHeaders,
          ...(session.authProof ? { Authorization: `Bearer ${session.authProof}` } : {}),
        },
        body: JSON.stringify({
          publicName: cleanPublicName,
          mode,
          width: clampedWidth,
          height: clampedHeight,
          fps: clampedFps,
          frameCount: clampedFrameCount,
          layerCount: clampedLayerCount,
          iterations: cryptoPayload.iterations,
          saltBase64: cryptoPayload.saltBase64,
          ...(cryptoPayload.wrappedDek ? { wrappedDek: cryptoPayload.wrappedDek } : {}),
          ...(cryptoPayload.keyVersion ? { keyVersion: cryptoPayload.keyVersion } : {}),
          ...(activeDekBase64 ? { creatorDekBase64: activeDekBase64 } : {}),
          crypto: cryptoPayload,
        }),
      },
      networkTimeoutMs
    );
    if (res.ok) {
      syncedToServer = true;
      if (!syncedToCloud) {
        const data = await res.json().catch(() => null);
        if (data?.summary?.id) {
          Object.assign(updatedSummary, data.summary, { source: 'server' });
        } else {
          updatedSummary.source = 'server';
        }
      }
    } else if (res.status === 404 && session.authProof) {
      const createRes = await fetchWithTimeout(
        apiUrl('/api/private-vaults'),
        {
          method: 'POST',
          headers: privHeaders,
          body: JSON.stringify({
            id: session.vaultId,
            publicName: cleanPublicName,
            ownerAlias: session.ownerAlias,
            ownerUid: preservedOwnerUid,
            creatorDekBase64: activeDekBase64,
            mode,
            width: clampedWidth,
            height: clampedHeight,
            fps: clampedFps,
            frameCount: clampedFrameCount,
            layerCount: clampedLayerCount,
            authSalt: session.authSalt,
            authProof: session.authProof,
            crypto: cryptoPayload,
          }),
        },
        networkTimeoutMs
      );
      if (createRes.ok) {
        syncedToServer = true;
        if (!syncedToCloud) {
          updatedSummary.source = 'server';
        }
      }
    }
  } catch {
    // Offline fallback already saved encrypted record locally
  }

  await upsertLocalPrivateVaultAsync({
    ...updatedSummary,
    crypto: cryptoPayload,
    localAuthHash,
    dekBase64: activeDekBase64,
    createdByMe: session.createdByMe,
    pendingCloudSync: !(syncedToCloud || (syncedToServer && !currentUser)),
  });
  invalidateCloudVaultDirectoryCache();

  return updatedSummary;
}

/**
 * Allows the verified creator (jonascapo283@gmail.com) OR the project owner who created the vault
 * to update its public name, owner alias, and/or password without altering saved artwork.
 */
export async function updatePrivateVaultCredentialsAndName(params: {
  vault: PrivateProjectPublicSummary;
  newPublicName: string;
  newOwnerAlias?: string;
  newPassword?: string;
  currentPassword?: string;
}): Promise<PrivateProjectPublicSummary> {
  const cleanName = params.newPublicName.trim().slice(0, 80);
  if (!cleanName) {
    throw new Error('Escribe un nombre público válido para el proyecto.');
  }
  const cleanPassword = params.newPassword ? params.newPassword : '';
  if (cleanPassword && cleanPassword.length < 4) {
    throw new Error('La nueva contraseña debe tener al menos 4 caracteres.');
  }
  const cleanOwnerAlias =
    typeof params.newOwnerAlias === 'string'
      ? params.newOwnerAlias.trim().slice(0, 50)
      : params.vault.ownerAlias || '';

  await auth.authStateReady().catch(() => {});
  const currentUser = auth.currentUser;
  const isCreator = isCreatorUser(currentUser);
  const isOwner = isVaultOwnedByCurrentUser(params.vault, currentUser);

  if (!isCreator && !isOwner) {
    throw new Error(
      'Solo el creador o el dueño que creó este proyecto pueden editar su nombre y clave.'
    );
  }

  if (params.vault.source === 'cloud' && (!currentUser || !currentUser.emailVerified)) {
    throw new Error(
      'Inicia sesión con tu cuenta Google para actualizar el nombre o la clave de un proyecto en la nube.'
    );
  }

  const deviceRecords = await syncPrivateVaultsFromDevice();
  const localRec =
    deviceRecords.find((r) => r.id === params.vault.id) ||
    loadLocalPrivateVaults().find((r) => r.id === params.vault.id) ||
    null;

  let resolvedSummary = params.vault;
  let encryptedCrypto: PrivateVaultCryptoPayload | null = null;
  let dekBase64: string | null = null;

  // 1. Fetch latest Firestore payload + DEK if signed in AND authorized
  let cloudPermissionError: Error | null = null;
  let existsInCloud = false;
  if (currentUser?.emailVerified) {
    const cloudResult = await fetchEncryptedPayloadFromFirestore(params.vault).catch((err) => {
      cloudPermissionError = err instanceof Error ? err : new Error(String(err));
      return null;
    });
    if (cloudResult) {
      existsInCloud = true;
      resolvedSummary = cloudResult.summary;
      encryptedCrypto = cloudResult.crypto;
      if (
        canAccessCreatorEscrow({
          userUid: currentUser.uid,
          userEmail: currentUser.email,
          userEmailVerified: currentUser.emailVerified,
          vaultExistsInCloud: true,
          parentOwnerUid: cloudResult.summary.ownerUid || null,
        })
      ) {
        try {
          const fsLookup = await fetchCreatorAccessDekFromFirestore(
            params.vault.id,
            cloudResult.summary.ownerUid || null,
            true
          );
          if (fsLookup.dekBase64) dekBase64 = fsLookup.dekBase64;
        } catch (err) {
          cloudPermissionError = err instanceof Error ? err : new Error(String(err));
        }
      }
    }
  }

  // 2. Try Express server privileged unlock
  const serverPriv =
    !encryptedCrypto || !dekBase64 ? await fetchPrivilegedVaultFromServer(params.vault.id) : null;
  if (serverPriv) {
    if (!encryptedCrypto || serverPriv.summary.updatedAt > resolvedSummary.updatedAt) {
      resolvedSummary = serverPriv.summary;
      encryptedCrypto = serverPriv.crypto;
    }
    if (!dekBase64 && serverPriv.dekBase64) {
      dekBase64 = serverPriv.dekBase64;
    }
  }

  // 3. Local device fallback
  if (!dekBase64 && localRec?.dekBase64) {
    dekBase64 = localRec.dekBase64;
  }
  if (!encryptedCrypto && localRec?.crypto) {
    resolvedSummary = toPublicVaultSummary(localRec);
    encryptedCrypto = localRec.crypto;
  }

  if (cloudPermissionError && !dekBase64) {
    throw cloudPermissionError;
  }

  if (!encryptedCrypto) {
    throw new Error('No se encontró el contenido cifrado de este proyecto para actualizarlo.');
  }

  let needsChunkReencryption = false;
  let migratedProject: Project | null = null;

  // 4. Only decrypt when DEK isn't in escrow (true v1 legacy vault); never overwrite with empty canvas
  if (!dekBase64) {
    if (!params.currentPassword) {
      throw new Error(LEGACY_PASSWORD_REQUIRED);
    }
    const dec = await decryptProjectAndDekWithPassword(encryptedCrypto, params.currentPassword);
    migratedProject = { ...dec.project, name: cleanName, updatedAt: Date.now() };
    if (dec.dekBase64) {
      dekBase64 = dec.dekBase64;
    } else {
      needsChunkReencryption = true;
    }
  }

  let nextAuthSalt = resolvedSummary.authSalt;
  let nextSaltBase64 = encryptedCrypto.saltBase64;
  let nextIterations = encryptedCrypto.iterations || 150000;
  let nextIvBase64 = encryptedCrypto.ivBase64;
  let nextCiphertext = encryptedCrypto.ciphertextBase64;
  let nextWrappedDek = encryptedCrypto.wrappedDek;
  let nextAuthProof = '';
  let nextLocalAuthHash = localRec?.localAuthHash;

  if (needsChunkReencryption && migratedProject) {
    const effectiveLegacyPassword = cleanPassword || params.currentPassword!;
    const encrypted = await encryptProjectWithPassword(
      migratedProject,
      effectiveLegacyPassword
    );
    dekBase64 = encrypted.dekBase64;
    nextAuthSalt = encrypted.authSalt;
    nextAuthProof = encrypted.authProof;
    nextLocalAuthHash = encrypted.localAuthHash;
    nextSaltBase64 = encrypted.cryptoPayload.saltBase64;
    nextIterations = encrypted.cryptoPayload.iterations;
    nextIvBase64 = encrypted.cryptoPayload.ivBase64;
    nextCiphertext = encrypted.cryptoPayload.ciphertextBase64;
    nextWrappedDek = encrypted.cryptoPayload.wrappedDek;
  } else if (dekBase64 && cleanPassword) {
    const wrapInfo = await wrapDekWithPassword(dekBase64, cleanPassword);
    nextAuthSalt = wrapInfo.authSalt;
    nextSaltBase64 = wrapInfo.saltBase64;
    nextIterations = wrapInfo.iterations;
    nextWrappedDek = wrapInfo.wrappedDek;
    nextAuthProof = wrapInfo.authProof;
    nextLocalAuthHash = wrapInfo.localAuthHash;
  }

  const nextCryptoPayload: PrivateVaultCryptoPayload = {
    algorithm: 'AES-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations: nextIterations,
    saltBase64: nextSaltBase64,
    ivBase64: nextIvBase64,
    ciphertextBase64: nextCiphertext,
    ...(nextWrappedDek ? { wrappedDek: nextWrappedDek, keyVersion: 2 } : {}),
  };

  let updatedCloud = false;
  let updatedServer = false;
  let cloudUpdateError: Error | null = null;

  // 5. Update Firestore atomically
  await auth.authStateReady().catch(() => {});
  const activeWriteUser = auth.currentUser;
  if (activeWriteUser?.emailVerified) {
    const vaultPath = `${FIRESTORE_COLLECTION}/${params.vault.id}`;
    try {
      const vaultRef = doc(db, FIRESTORE_COLLECTION, params.vault.id);
      const snap = await getDoc(vaultRef);
      if (snap.exists()) {
        existsInCloud = true;
        const snapData = snap.data();
        const docOwnerUid = String(snapData.ownerUid || '');
        if (
          !canAccessCreatorEscrow({
            userUid: activeWriteUser.uid,
            userEmail: activeWriteUser.email,
            userEmailVerified: activeWriteUser.emailVerified,
            vaultExistsInCloud: true,
            parentOwnerUid: docOwnerUid,
          })
        ) {
          throw new Error(
            'Solo el creador o el dueño original de este proyecto en la nube pueden modificar su nombre o clave.'
          );
        }
        const chunks = splitCiphertextIntoChunks(nextCiphertext);

        const updatePayload: Record<string, any> = {
          publicName: cleanName,
          publicNameNormalized: (normalizeVaultSearchText(cleanName) || 'proyecto').slice(0, 80),
          ownerAlias: cleanOwnerAlias,
          authSalt: nextAuthSalt,
          iterations: nextIterations,
          saltBase64: nextSaltBase64,
          ivBase64: nextIvBase64,
          searchTokens: buildSearchTokens(cleanName, cleanOwnerAlias),
          updatedAt: serverTimestamp(),
        };
        if (nextWrappedDek) {
          updatePayload.wrappedDek = nextWrappedDek;
          updatePayload.keyVersion = 2;
        }
        if (needsChunkReencryption) {
          updatePayload.chunkCount = chunks.length;
        }

        if (needsChunkReencryption) {
          await commitFirestoreVaultChunksAndKey({
            vaultId: params.vault.id,
            docOwnerUid,
            updateFields: updatePayload,
            chunks,
            dekBase64,
          });
        } else {
          const batch = writeBatch(db);
          batch.update(vaultRef, updatePayload);
          if (
            canWriteCreatorEscrow({
              userUid: activeWriteUser.uid,
              userEmail: activeWriteUser.email,
              userEmailVerified: activeWriteUser.emailVerified,
              vaultExistsInCloud: true,
              parentOwnerUid: docOwnerUid,
              dekBase64,
            })
          ) {
            batch.set(
              doc(db, FIRESTORE_COLLECTION, params.vault.id, 'creator_access', 'key'),
              {
                vaultId: params.vault.id,
                ownerUid: docOwnerUid,
                dekBase64,
                updatedAt: serverTimestamp(),
              }
            );
          }
          await batch.commit();
        }

        updatedCloud = true;
      }
    } catch (err: any) {
      if (isPermissionDeniedError(err)) {
        handleFirestoreError(err, OperationType.UPDATE, vaultPath);
      }
      cloudUpdateError = err instanceof Error ? err : new Error(String(err));
    }
  }

  // 6. Update Express server
  try {
    const privHeaders = await buildPrivilegedHeaders();
    const passwordUpdated = Boolean(cleanPassword || needsChunkReencryption);
    const res = await fetchWithTimeout(
      apiUrl(`/api/private-vaults/${encodeURIComponent(params.vault.id)}`),
      {
        method: 'PUT',
        headers: privHeaders,
        body: JSON.stringify({
          publicName: cleanName,
          ownerAlias: cleanOwnerAlias,
          ...(passwordUpdated
            ? {
                newAuthSalt: nextAuthSalt,
                newAuthProof: nextAuthProof,
                iterations: nextIterations,
                saltBase64: nextSaltBase64,
                wrappedDek: nextWrappedDek,
                keyVersion: 2,
              }
            : {}),
          ...(dekBase64 ? { creatorDekBase64: dekBase64 } : {}),
          ...(needsChunkReencryption ? { crypto: nextCryptoPayload } : {}),
        }),
      },
      6000
    );
    if (res.ok) {
      updatedServer = true;
    }
  } catch {
    // ignore offline server
  }

  if ((existsInCloud || params.vault.source === 'cloud') && !updatedCloud) {
    if (cloudUpdateError) throw cloudUpdateError;
    throw new Error('No se pudieron guardar los cambios del proyecto en la nube.');
  }

  if (!updatedCloud && !updatedServer && !localRec) {
    if (cloudUpdateError) throw cloudUpdateError;
    throw new Error('No se pudo guardar el cambio en la nube ni en el servidor.');
  }

  const finalSummary: PrivateProjectPublicSummary = {
    ...resolvedSummary,
    publicName: cleanName,
    ownerAlias: cleanOwnerAlias || undefined,
    authSalt: nextAuthSalt,
    iterations: nextIterations,
    saltBase64: nextSaltBase64,
    ivBase64: nextIvBase64,
    wrappedDek: nextWrappedDek,
    keyVersion: nextWrappedDek ? 2 : resolvedSummary.keyVersion,
    updatedAt: Date.now(),
    source: updatedCloud ? 'cloud' : updatedServer ? 'server' : resolvedSummary.source || 'local',
  };

  await upsertLocalPrivateVaultAsync({
    ...finalSummary,
    crypto: nextCryptoPayload,
    localAuthHash: nextLocalAuthHash,
    dekBase64: dekBase64 || undefined,
    createdByMe: localRec?.createdByMe ?? isOwner,
    pendingCloudSync: !updatedCloud && finalSummary.source === 'cloud',
  });
  invalidateCloudVaultDirectoryCache();

  return finalSummary;
}

export async function deletePrivateVault(
  summary: PrivateProjectPublicSummary
): Promise<void> {
  await auth.authStateReady().catch(() => {});
  const currentUser = auth.currentUser;
  const vaultPath = `${FIRESTORE_COLLECTION}/${summary.id}`;
  const chunksPath = `${vaultPath}/chunks`;
  const creatorAccessPath = `${vaultPath}/creator_access/key`;

  if (
    shouldMutateFirestoreForVaultDelete({
      userUid: currentUser?.uid,
      userEmailVerified: currentUser?.emailVerified,
    })
  ) {
    const vaultRef = doc(db, FIRESTORE_COLLECTION, summary.id);
    let snap;
    try {
      snap = await getDoc(vaultRef);
    } catch (err: any) {
      if (isPermissionDeniedError(err)) {
        handleFirestoreError(err, OperationType.GET, vaultPath);
      }
      throw err instanceof Error ? err : new Error(String(err));
    }

    if (snap.exists()) {
      const parentData = snap.data();
      const ownerUid = typeof parentData?.ownerUid === 'string' ? parentData.ownerUid : null;
      if (
        !canDeleteCloudVault({
          userUid: currentUser?.uid,
          userEmail: currentUser?.email,
          userEmailVerified: currentUser?.emailVerified,
          parentOwnerUid: ownerUid,
        })
      ) {
        throw new Error(
          'Solo el creador o el dueño que publicó este proyecto en la nube pueden eliminarlo.'
        );
      }

      const listedChunkIds: string[] = [];
      try {
        const existingChunksSnap = await getDocs(
          fsQuery(
            collection(db, FIRESTORE_COLLECTION, summary.id, 'chunks'),
            where('vaultId', '==', summary.id),
            limit(MAX_CHUNKS)
          )
        );
        existingChunksSnap.forEach((cDoc) => {
          listedChunkIds.push(cDoc.id);
        });
      } catch (err: any) {
        if (isPermissionDeniedError(err)) {
          handleFirestoreError(err, OperationType.LIST, chunksPath);
        }
        throw err instanceof Error ? err : new Error(String(err));
      }

      const chunkIdsToDelete = planVaultChunkIdsToDelete({
        listedIds: listedChunkIds,
        chunkCount: Number(parentData?.chunkCount ?? summary.chunkCount ?? 0),
        maxChunks: MAX_CHUNKS,
      });

      const subDeletes: Promise<void>[] = chunkIdsToDelete.map((chunkId) =>
        deleteDoc(doc(db, FIRESTORE_COLLECTION, summary.id, 'chunks', chunkId)).catch((err) => {
          if (isPermissionDeniedError(err)) {
            handleFirestoreError(err, OperationType.DELETE, `${chunksPath}/${chunkId}`);
          }
          throw err;
        })
      );
      subDeletes.push(
        deleteDoc(doc(db, FIRESTORE_COLLECTION, summary.id, 'creator_access', 'key')).catch(
          (err) => {
            if (isPermissionDeniedError(err)) {
              handleFirestoreError(err, OperationType.DELETE, creatorAccessPath);
            }
          }
        )
      );
      await Promise.all(subDeletes);

      try {
        await deleteDoc(vaultRef);
      } catch (err: any) {
        if (isPermissionDeniedError(err)) {
          handleFirestoreError(err, OperationType.DELETE, vaultPath);
        }
        throw err instanceof Error ? err : new Error(String(err));
      }

      invalidateCloudVaultDirectoryCache();
    } else if (isCreatorUser(currentUser)) {
      // Best-effort orphan cleanup if parent doc is already absent in Firestore
      const fallbackIds = planVaultChunkIdsToDelete({
        listedIds: [],
        chunkCount: Number(summary.chunkCount || 0),
        maxChunks: MAX_CHUNKS,
      });
      await Promise.all([
        ...fallbackIds.map((chunkId) =>
          deleteDoc(doc(db, FIRESTORE_COLLECTION, summary.id, 'chunks', chunkId)).catch(() => {})
        ),
        deleteDoc(doc(db, FIRESTORE_COLLECTION, summary.id, 'creator_access', 'key')).catch(
          () => {}
        ),
      ]);
      invalidateCloudVaultDirectoryCache();
    }
  } else if (summary.source === 'cloud') {
    throw new Error(
      'Solo el creador o el dueño que publicó este proyecto en la nube pueden eliminarlo.'
    );
  }

  try {
    const privHeaders = await buildPrivilegedHeaders();
    const res = await fetch(
      apiUrl(`/api/private-vaults/${encodeURIComponent(summary.id)}`),
      {
        method: 'DELETE',
        headers: privHeaders,
      }
    );
    if (!res.ok && res.status !== 404) {
      const errData = await res.json().catch(() => null);
      if (errData?.error) {
        throw new Error(errData.error);
      }
    }
  } catch (err: any) {
    if (err?.message && !err.message.includes('Failed to fetch')) {
      throw err;
    }
  }

  removeLocalPrivateVault(summary.id);
}
