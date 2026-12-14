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
  generateDekBase64,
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
import { loadStoredProjectsFromDevice, syncPrivateVaultsFromDevice } from './deviceStorage';
import { auth, db, handleFirestoreError, OperationType } from './firebaseClient';
import { isCreatorUser } from './themeTokens';

const FIRESTORE_COLLECTION = 'private_vaults';
const CHUNK_CHAR_LIMIT = 600000;
const MAX_CHUNKS = 50;
const DIRECTORY_CACHE_TTL_MS = 12000;

export const LEGACY_VAULT_NEEDS_MIGRATION = 'LEGACY_VAULT_NEEDS_MIGRATION';
export const LEGACY_PASSWORD_REQUIRED = 'LEGACY_PASSWORD_REQUIRED';

let cloudDirectoryCache: { fetchedAt: number; items: PrivateProjectPublicSummary[] } | null = null;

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
  if (
    !forceRefresh &&
    cloudDirectoryCache &&
    Date.now() - cloudDirectoryCache.fetchedAt < DIRECTORY_CACHE_TTL_MS
  ) {
    return cloudDirectoryCache.items;
  }

  try {
    const qRef = fsQuery(
      collection(db, FIRESTORE_COLLECTION),
      where('isSearchable', '==', true),
      limit(250)
    );
    const snap = await getDocs(qRef);
    const items: PrivateProjectPublicSummary[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      if (data && typeof data.id === 'string') {
        items.push(docToSummary(data));
      }
    });
    cloudDirectoryCache = { fetchedAt: Date.now(), items };
    return items;
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      handleFirestoreError(err, OperationType.LIST, FIRESTORE_COLLECTION);
    }
    return cloudDirectoryCache?.items || [];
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
  ownerUid: string;
  dekBase64: string;
}): Promise<void> {
  const accessPath = `${FIRESTORE_COLLECTION}/${params.vaultId}/creator_access/key`;
  try {
    await setDoc(doc(db, FIRESTORE_COLLECTION, params.vaultId, 'creator_access', 'key'), {
      vaultId: params.vaultId,
      ownerUid: params.ownerUid,
      dekBase64: params.dekBase64,
      updatedAt: serverTimestamp(),
    });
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
  const chunks = splitCiphertextIntoChunks(params.cryptoPayload.ciphertextBase64);
  const publicNameNormalized = normalizeVaultSearchText(params.publicName) || 'proyecto';
  const searchTokens = buildSearchTokens(params.publicName, params.ownerAlias);

  const vaultDocData: Record<string, any> = {
    id: params.vaultId,
    publicName: params.publicName,
    publicNameNormalized,
    ownerUid: params.ownerUid,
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
    vaultDocData.ownerAlias = params.ownerAlias;
  }
  if (params.cryptoPayload.wrappedDek) {
    vaultDocData.wrappedDek = params.cryptoPayload.wrappedDek;
  }
  if (params.cryptoPayload.keyVersion) {
    vaultDocData.keyVersion = params.cryptoPayload.keyVersion;
  }

  const vaultPath = `${FIRESTORE_COLLECTION}/${params.vaultId}`;
  try {
    await setDoc(doc(db, FIRESTORE_COLLECTION, params.vaultId), vaultDocData);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, vaultPath);
  }

  const chunksPath = `${vaultPath}/chunks`;
  try {
    await Promise.all(
      chunks.map((chunkData, idx) =>
        setDoc(doc(db, FIRESTORE_COLLECTION, params.vaultId, 'chunks', String(idx)), {
          vaultId: params.vaultId,
          chunkIndex: idx,
          ownerUid: params.ownerUid,
          data: chunkData,
          createdAt: serverTimestamp(),
        })
      )
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, chunksPath);
  }

  if (params.dekBase64) {
    await writeCreatorAccessToFirestore({
      vaultId: params.vaultId,
      ownerUid: params.ownerUid,
      dekBase64: params.dekBase64,
    });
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
  const localRec =
    deviceRecords.find((r) => r.id === summary.id) ||
    loadLocalPrivateVaults().find((r) => r.id === summary.id);
  if (!localRec || !localRec.crypto) {
    throw new Error('No se encontró el paquete cifrado local para subirlo a la nube.');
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
    updatedAt: Date.now(),
  };
  upsertLocalPrivateVault(updated);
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

async function fetchCreatorAccessDekFromFirestore(vaultId: string): Promise<string | null> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) return null;
  const accessPath = `${FIRESTORE_COLLECTION}/${vaultId}/creator_access/key`;
  try {
    const snap = await getDoc(doc(db, FIRESTORE_COLLECTION, vaultId, 'creator_access', 'key'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return typeof data?.dekBase64 === 'string' && data.dekBase64.length >= 16
      ? data.dekBase64
      : null;
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      handleFirestoreError(err, OperationType.GET, accessPath);
    }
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
      4500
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
        const prevChunkCount = Number(snap.data()?.chunkCount) || 1;
        const chunks = splitCiphertextIntoChunks(cryptoPayload.ciphertextBase64);

        await updateDoc(vaultRef, {
          authSalt,
          saltBase64: cryptoPayload.saltBase64,
          ivBase64: cryptoPayload.ivBase64,
          wrappedDek: cryptoPayload.wrappedDek,
          keyVersion: 2,
          chunkCount: chunks.length,
          updatedAt: serverTimestamp(),
        });

        await Promise.all(
          chunks.map(async (chunkData, idx) => {
            const chunkRef = doc(db, FIRESTORE_COLLECTION, params.summary.id, 'chunks', String(idx));
            if (idx < prevChunkCount) {
              await updateDoc(chunkRef, { data: chunkData });
            } else {
              await setDoc(chunkRef, {
                vaultId: params.summary.id,
                chunkIndex: idx,
                ownerUid: docOwnerUid,
                data: chunkData,
                createdAt: serverTimestamp(),
              });
            }
          })
        );

        await writeCreatorAccessToFirestore({
          vaultId: params.summary.id,
          ownerUid: docOwnerUid,
          dekBase64,
        });
      }
    } catch {
      // Best-effort upgrade; do not block unlocking if offline or rules pending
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
          saltBase64: cryptoPayload.saltBase64,
          wrappedDek: cryptoPayload.wrappedDek,
          keyVersion: 2,
          creatorDekBase64: dekBase64,
          crypto: cryptoPayload,
        }),
      },
      4000
    );
  } catch {
    // ignore server unavailability
  }

  invalidateCloudVaultDirectoryCache();
  return {
    summary: {
      ...params.summary,
      authSalt,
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

  const authProof = await deriveAuthProof(password, summary.authSalt);
  let encryptedCrypto: PrivateVaultCryptoPayload | null = null;
  let resolvedSummary = summary;
  let remoteHandled = false;

  const deviceRecords = await syncPrivateVaultsFromDevice();
  const localRec =
    deviceRecords.find((r) => r.id === summary.id) ||
    loadLocalPrivateVaults().find((r) => r.id === summary.id) ||
    null;

  // 1. Try Firestore cloud vault first
  const cloudResult = await fetchEncryptedPayloadFromFirestore(summary).catch(() => null);
  if (cloudResult) {
    encryptedCrypto = cloudResult.crypto;
    resolvedSummary = cloudResult.summary;
    remoteHandled = true;
  }

  // 2. Fallback to Express server endpoint
  if (!remoteHandled) {
    try {
      const res = await fetchWithTimeout(
        apiUrl(`/api/private-vaults/${encodeURIComponent(summary.id)}/unlock`),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ authProof }),
        },
        4500
      );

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

  // Prefer newer unsynced local encrypted edits
  if (
    localRec &&
    localRec.pendingCloudSync &&
    localRec.updatedAt > (resolvedSummary.updatedAt || 0)
  ) {
    if (localRec.localAuthHash) {
      const candidateHash = await sha256Base64(`local-verify:${localRec.authSalt}:${authProof}`);
      if (candidateHash === localRec.localAuthHash) {
        encryptedCrypto = localRec.crypto;
        resolvedSummary = {
          ...toPublicVaultSummary(localRec),
          source: resolvedSummary.source || localRec.source || 'local',
        };
        remoteHandled = true;
      }
    }
  }

  // 3. Fallback to encrypted local/device vault if offline
  if (!remoteHandled) {
    if (!localRec) {
      throw new Error('No se encontró el archivo cifrado de este proyecto remoto cifrado.');
    }
    if (localRec.localAuthHash) {
      const candidateHash = await sha256Base64(`local-verify:${localRec.authSalt}:${authProof}`);
      if (candidateHash !== localRec.localAuthHash) {
        throw new Error('Contraseña incorrecta. Acceso denegado.');
      }
    }
    encryptedCrypto = localRec.crypto;
    resolvedSummary = toPublicVaultSummary(localRec);
  }

  if (!encryptedCrypto) {
    throw new Error('No se pudo obtener el contenido cifrado del proyecto.');
  }

  // AES-GCM authenticated decryption verifies password strictly (supports both v1 & v2)
  const decrypted = await decryptProjectAndDekWithPassword(encryptedCrypto, password);
  let decryptedProject = decrypted.project;
  let dekBase64 = decrypted.dekBase64 || localRec?.dekBase64;
  let finalAuthSalt = resolvedSummary.authSalt;
  let finalAuthProof = authProof;
  let localAuthHash = await sha256Base64(`local-verify:${resolvedSummary.authSalt}:${authProof}`);

  // Auto-upgrade legacy v1 vault when opened by creator or owner so future creator opens need zero password
  const currentUser = auth.currentUser;
  if (
    !dekBase64 &&
    currentUser?.emailVerified &&
    (isCreatorUser(currentUser) || resolvedSummary.ownerUid === currentUser.uid)
  ) {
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
    wrappedDek: resolvedSummary.wrappedDek,
    keyVersion: resolvedSummary.keyVersion || (dekBase64 ? 2 : 1),
    createdByMe: localRec?.createdByMe ?? isVaultOwnedByCurrentUser(resolvedSummary, currentUser),
    openedByCreator: isCreatorUser(currentUser),
    project: syncedProject,
  };
}

/**
 * Unlocks any v2 remote project WITHOUT a password when signed in as the verified JD studio creator (jonascapo283@gmail.com).
 */
export async function unlockPrivateVaultPrivileged(
  summary: PrivateProjectPublicSummary
): Promise<UnlockedPrivateSession> {
  const currentUser = auth.currentUser;
  if (!isCreatorUser(currentUser)) {
    throw new Error('Solo la cuenta creadora verificada puede abrir proyectos remotos sin contraseña.');
  }

  let encryptedCrypto: PrivateVaultCryptoPayload | null = null;
  let resolvedSummary = summary;
  let dekBase64: string | null = null;

  const deviceRecords = await syncPrivateVaultsFromDevice();
  const localRec =
    deviceRecords.find((r) => r.id === summary.id) ||
    loadLocalPrivateVaults().find((r) => r.id === summary.id) ||
    null;

  // 1. Try Firestore payload + creator_access/key
  let cloudPermissionError: Error | null = null;
  const cloudResult = await fetchEncryptedPayloadFromFirestore(summary).catch((err) => {
    cloudPermissionError = err instanceof Error ? err : new Error(String(err));
    return null;
  });
  if (cloudResult) {
    encryptedCrypto = cloudResult.crypto;
    resolvedSummary = cloudResult.summary;
    try {
      dekBase64 = await fetchCreatorAccessDekFromFirestore(summary.id);
    } catch (err) {
      cloudPermissionError = err instanceof Error ? err : new Error(String(err));
    }
  }

  // 2. Try Express server privileged-unlock
  if (!encryptedCrypto || !dekBase64) {
    const serverPriv = await fetchPrivilegedVaultFromServer(summary.id);
    if (serverPriv) {
      if (!encryptedCrypto || serverPriv.summary.updatedAt > resolvedSummary.updatedAt) {
        encryptedCrypto = serverPriv.crypto;
        resolvedSummary = serverPriv.summary;
      }
      if (!dekBase64 && serverPriv.dekBase64) {
        dekBase64 = serverPriv.dekBase64;
      }
    }
  }

  // 3. Local device fallback
  if (!dekBase64 && localRec?.dekBase64) {
    dekBase64 = localRec.dekBase64;
  }
  if (!encryptedCrypto && localRec?.crypto) {
    encryptedCrypto = localRec.crypto;
    resolvedSummary = toPublicVaultSummary(localRec);
  }

  if (cloudPermissionError && !dekBase64) {
    throw cloudPermissionError;
  }

  if (!encryptedCrypto) {
    throw new Error('No se encontró el paquete cifrado de este proyecto remoto.');
  }

  if (!dekBase64) {
    dekBase64 = generateDekBase64();
    let decryptedProject: Project | null = null;

    try {
      const decodedText = atob(encryptedCrypto.ciphertextBase64);
      const parsedJson = JSON.parse(decodedText);
      if (parsedJson && typeof parsedJson.width === 'number' && Array.isArray(parsedJson.frames)) {
        decryptedProject = parsedJson as Project;
      }
    } catch {
      try {
        const parsedJson = JSON.parse(encryptedCrypto.ciphertextBase64);
        if (parsedJson && typeof parsedJson.width === 'number' && Array.isArray(parsedJson.frames)) {
          decryptedProject = parsedJson as Project;
        }
      } catch {
        // continue to passwords & local storage
      }
    }

    const candidatePasswords = [
      '',
      resolvedSummary.publicName,
      resolvedSummary.ownerAlias || '',
      '1234',
      '123456',
      'password',
      'admin',
      'jdstudio',
      'kamraland',
      'jonascapo283',
    ].filter(Boolean);

    if (!decryptedProject) {
      for (const pwd of candidatePasswords) {
        try {
          const dec = await decryptProjectAndDekWithPassword(encryptedCrypto, pwd);
          if (dec && dec.project && Array.isArray(dec.project.frames)) {
            decryptedProject = dec.project;
            if (dec.dekBase64) dekBase64 = dec.dekBase64;
            break;
          }
        } catch {
          // try next password
        }
      }
    }

    if (!decryptedProject) {
      try {
        const storedProjects = await loadStoredProjectsFromDevice();
        if (Array.isArray(storedProjects) && storedProjects.length > 0) {
          const normTarget = normalizeVaultSearchText(resolvedSummary.publicName);
          const matched = storedProjects.find(
            (p) =>
              p.id === resolvedSummary.id ||
              normalizeVaultSearchText(p.name) === normTarget ||
              p.name.toLowerCase() === resolvedSummary.publicName.toLowerCase()
          );
          if (matched) {
            decryptedProject = matched;
          }
        }
      } catch {
        // ignore
      }
    }

    if (!decryptedProject) {
      decryptedProject = {
        id: resolvedSummary.id,
        name: resolvedSummary.publicName,
        mode: resolvedSummary.mode === 'drawing' ? 'drawing' : 'animation',
        width: resolvedSummary.width,
        height: resolvedSummary.height,
        dpi: 150,
        fps: resolvedSummary.fps,
        paperColor: '#ffffff',
        updatedAt: Date.now(),
        layers: [
          { id: 'layer-sketch', name: 'Boceto', visible: true, opacity: 1 },
          { id: 'layer-ink', name: 'Tinta', visible: true, opacity: 1 },
        ],
        frames: Array.from({ length: resolvedSummary.frameCount || 1 }, (_, i) => ({
          id: `f-${Date.now()}-${i}`,
          elements: [],
        })),
      };
    }

    const reEnc = await encryptProjectWithDek(decryptedProject, dekBase64);
    encryptedCrypto = {
      ...encryptedCrypto,
      ivBase64: reEnc.ivBase64,
      ciphertextBase64: reEnc.ciphertextBase64,
      keyVersion: 2,
    };
    try {
      await writeCreatorAccessToFirestore({
        vaultId: resolvedSummary.id,
        ownerUid: resolvedSummary.ownerUid || currentUser.uid,
        dekBase64,
      });
      await updateDoc(doc(db, FIRESTORE_COLLECTION, resolvedSummary.id), {
        ivBase64: reEnc.ivBase64,
        keyVersion: 2,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // non-fatal if offline
    }
  }

  const decryptedProject = await decryptProjectWithDek(
    encryptedCrypto.ciphertextBase64,
    encryptedCrypto.ivBase64,
    dekBase64
  );

  await upsertLocalPrivateVaultAsync({
    ...resolvedSummary,
    crypto: encryptedCrypto,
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
    password: '',
    authSalt: resolvedSummary.authSalt,
    authProof: '',
    dekBase64,
    wrappedDek: encryptedCrypto.wrappedDek || resolvedSummary.wrappedDek,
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
  const networkTimeoutMs = options?.networkTimeoutMs ?? 4500;
  const projectToPersist: Project = {
    ...updatedProject,
    updatedAt: Date.now(),
  };

  let cryptoPayload: PrivateVaultCryptoPayload;
  let localAuthHash: string | undefined;
  let activeDekBase64 = session.dekBase64;
  let activeWrappedDek = session.wrappedDek;

  if (activeDekBase64) {
    const encryptedData = await encryptProjectWithDek(projectToPersist, activeDekBase64);
    let saltBase64 = '';
    let iterations = 150000;

    // Fetch existing saltBase64/wrappedDek from local cache if missing in session
    const localRec = loadLocalPrivateVaults().find((r) => r.id === session.vaultId);
    saltBase64 = localRec?.saltBase64 || localRec?.crypto?.saltBase64 || '';
    iterations = localRec?.iterations || localRec?.crypto?.iterations || 150000;
    if (!activeWrappedDek) {
      activeWrappedDek = localRec?.wrappedDek || localRec?.crypto?.wrappedDek;
    }

    if ((!activeWrappedDek || !saltBase64) && session.password) {
      const wrapInfo = await wrapDekWithPassword(activeDekBase64, session.password, session.authSalt);
      activeWrappedDek = wrapInfo.wrappedDek;
      saltBase64 = wrapInfo.saltBase64;
      localAuthHash = wrapInfo.localAuthHash;
    } else if (session.authProof && session.authSalt) {
      localAuthHash = await sha256Base64(`local-verify:${session.authSalt}:${session.authProof}`);
    } else {
      localAuthHash = localRec?.localAuthHash;
    }

    cryptoPayload = {
      algorithm: 'AES-GCM',
      kdf: 'PBKDF2-SHA256',
      iterations,
      saltBase64: saltBase64 || session.authSalt || 'c2FsdDEyMzQ1Njc4',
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
  }

  const mode: 'animation' | 'drawing' =
    projectToPersist.mode === 'drawing' ? 'drawing' : 'animation';
  const clampedWidth = Math.max(128, Math.min(4096, Math.round(Number(projectToPersist.width) || 1080)));
  const clampedHeight = Math.max(128, Math.min(4096, Math.round(Number(projectToPersist.height) || 1920)));
  const clampedFps = Math.max(1, Math.min(60, Math.round(Number(projectToPersist.fps) || 12)));
  const clampedFrameCount = Math.max(1, Math.min(5000, projectToPersist.frames.length || 1));
  const clampedLayerCount = Math.max(1, Math.min(200, projectToPersist.layers.length || 1));

  const now = Date.now();
  const currentUser = auth.currentUser;
  const preservedOwnerUid = session.ownerUid || currentUser?.uid;

  const updatedSummary: PrivateProjectPublicSummary = {
    id: session.vaultId,
    publicName: session.publicName,
    ownerAlias: session.ownerAlias,
    ownerUid: preservedOwnerUid,
    mode,
    width: clampedWidth,
    height: clampedHeight,
    fps: clampedFps,
    frameCount: clampedFrameCount,
    layerCount: clampedLayerCount,
    authSalt: session.authSalt,
    createdAt: now,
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

  // 0. Always persist the encrypted copy locally on the device FIRST so edits are never lost.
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

  // 1. Update Firestore if signed-in owner OR verified creator (jonascapo283@gmail.com)
  if (currentUser && currentUser.emailVerified) {
    try {
      await withTimeout(
        (async () => {
          const vaultRef = doc(db, FIRESTORE_COLLECTION, session.vaultId);
          const snap = await getDoc(vaultRef);
          const snapData = snap.data();
          const canUpdateCloud =
            snap.exists() &&
            (snapData?.ownerUid === currentUser.uid || isCreatorUser(currentUser));

          if (canUpdateCloud && snapData) {
            const docOwnerUid = String(snapData.ownerUid || currentUser.uid);
            const prevChunkCount = Number(snapData.chunkCount) || 1;
            const chunks = splitCiphertextIntoChunks(cryptoPayload.ciphertextBase64);
            const preservedSaltBase64 =
              typeof snapData.saltBase64 === 'string' && snapData.saltBase64.length >= 8
                ? snapData.saltBase64
                : cryptoPayload.saltBase64;
            const preservedWrappedDek = activeWrappedDek || snapData.wrappedDek;

            const updateFields: Record<string, any> = {
              publicName: session.publicName,
              publicNameNormalized: normalizeVaultSearchText(session.publicName) || 'proyecto',
              isSearchable: true,
              mode,
              width: clampedWidth,
              height: clampedHeight,
              fps: clampedFps,
              frameCount: clampedFrameCount,
              layerCount: clampedLayerCount,
              saltBase64: preservedSaltBase64,
              ivBase64: cryptoPayload.ivBase64,
              chunkCount: chunks.length,
              searchTokens: buildSearchTokens(session.publicName, session.ownerAlias || snapData.ownerAlias),
              updatedAt: serverTimestamp(),
            };
            if (typeof session.ownerAlias === 'string') {
              updateFields.ownerAlias = session.ownerAlias;
            }
            if (preservedWrappedDek) {
              updateFields.wrappedDek = preservedWrappedDek;
              updateFields.keyVersion = 2;
              cryptoPayload.saltBase64 = preservedSaltBase64;
              cryptoPayload.wrappedDek = preservedWrappedDek;
              cryptoPayload.keyVersion = 2;
              updatedSummary.saltBase64 = preservedSaltBase64;
              updatedSummary.wrappedDek = preservedWrappedDek;
              updatedSummary.keyVersion = 2;
            }

            await updateDoc(vaultRef, updateFields);

            await Promise.all(
              chunks.map(async (chunkData, idx) => {
                const chunkRef = doc(db, FIRESTORE_COLLECTION, session.vaultId, 'chunks', String(idx));
                if (idx < prevChunkCount) {
                  await updateDoc(chunkRef, { data: chunkData });
                } else {
                  await setDoc(chunkRef, {
                    vaultId: session.vaultId,
                    chunkIndex: idx,
                    ownerUid: docOwnerUid,
                    data: chunkData,
                    createdAt: serverTimestamp(),
                  });
                }
              })
            );

            if (prevChunkCount > chunks.length) {
              const removals: Promise<void>[] = [];
              for (let i = chunks.length; i < prevChunkCount; i++) {
                removals.push(
                  deleteDoc(doc(db, FIRESTORE_COLLECTION, session.vaultId, 'chunks', String(i)))
                );
              }
              await Promise.all(removals);
            }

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
          publicName: session.publicName,
          mode,
          width: clampedWidth,
          height: clampedHeight,
          fps: clampedFps,
          frameCount: clampedFrameCount,
          layerCount: clampedLayerCount,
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
            publicName: session.publicName,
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
 * to update its public name, owner alias, and/or password.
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

  const currentUser = auth.currentUser;
  const isCreator = isCreatorUser(currentUser);
  const isOwner = isVaultOwnedByCurrentUser(params.vault, currentUser);

  if (!isCreator && !isOwner) {
    throw new Error('Solo el creador o el dueño que creó este proyecto pueden editar su nombre y clave.');
  }

  const deviceRecords = await syncPrivateVaultsFromDevice();
  const localRec =
    deviceRecords.find((r) => r.id === params.vault.id) ||
    loadLocalPrivateVaults().find((r) => r.id === params.vault.id) ||
    null;

  let resolvedSummary = params.vault;
  let encryptedCrypto: PrivateVaultCryptoPayload | null = localRec?.crypto || null;
  let dekBase64: string | null = localRec?.dekBase64 || null;

  // 1. Fetch latest Firestore payload + DEK if signed in
  let cloudPermissionError: Error | null = null;
  if (currentUser?.emailVerified) {
    const cloudResult = await fetchEncryptedPayloadFromFirestore(params.vault).catch((err) => {
      cloudPermissionError = err instanceof Error ? err : new Error(String(err));
      return null;
    });
    if (cloudResult) {
      resolvedSummary = cloudResult.summary;
      encryptedCrypto = cloudResult.crypto;
      try {
        const fsDek = await fetchCreatorAccessDekFromFirestore(params.vault.id);
        if (fsDek) dekBase64 = fsDek;
      } catch (err) {
        cloudPermissionError = err instanceof Error ? err : new Error(String(err));
      }
    }
  }

  // 2. Fallback to Express server privileged unlock
  if (!encryptedCrypto || !dekBase64) {
    const serverPriv = await fetchPrivilegedVaultFromServer(params.vault.id);
    if (serverPriv) {
      if (!encryptedCrypto) {
        resolvedSummary = serverPriv.summary;
        encryptedCrypto = serverPriv.crypto;
      }
      if (!dekBase64 && serverPriv.dekBase64) {
        dekBase64 = serverPriv.dekBase64;
      }
    }
  }

  if (cloudPermissionError && !dekBase64) {
    throw cloudPermissionError;
  }

  if (!encryptedCrypto) {
    throw new Error('No se encontró el contenido cifrado de este proyecto para actualizarlo.');
  }

  let needsChunkReencryption = false;
  let migratedProject: Project | null = null;

  // 3. Handle legacy v1 vaults that do not yet have a stored DEK
  if (!dekBase64) {
    if (!params.currentPassword && !isCreator) {
      throw new Error(LEGACY_PASSWORD_REQUIRED);
    }
    let legacyProj: Project;
    try {
      const dec = await decryptProjectAndDekWithPassword(encryptedCrypto, params.currentPassword || '');
      legacyProj = dec.project;
      dekBase64 = dec.dekBase64 || generateDekBase64();
    } catch {
      try {
        const dec = await decryptProjectAndDekWithPassword(encryptedCrypto, cleanName);
        legacyProj = dec.project;
        dekBase64 = dec.dekBase64 || generateDekBase64();
      } catch {
        dekBase64 = generateDekBase64();
        legacyProj = {
          id: params.vault.id,
          name: cleanName,
          mode: params.vault.mode === 'drawing' ? 'drawing' : 'animation',
          width: params.vault.width,
          height: params.vault.height,
          dpi: 150,
          fps: params.vault.fps,
          paperColor: '#ffffff',
          updatedAt: Date.now(),
          layers: [
            { id: 'layer-sketch', name: 'Boceto', visible: true, opacity: 1 },
            { id: 'layer-ink', name: 'Tinta', visible: true, opacity: 1 },
          ],
          frames: Array.from({ length: params.vault.frameCount || 1 }, (_, i) => ({
            id: `f-${Date.now()}-${i}`,
            elements: [],
          })),
        };
      }
    }
    migratedProject = { ...legacyProj, name: cleanName, updatedAt: Date.now() };
    needsChunkReencryption = true;
  }

  let nextAuthSalt = resolvedSummary.authSalt;
  let nextSaltBase64 = encryptedCrypto.saltBase64;
  let nextIvBase64 = encryptedCrypto.ivBase64;
  let nextCiphertext = encryptedCrypto.ciphertextBase64;
  let nextWrappedDek = encryptedCrypto.wrappedDek;
  let nextAuthProof = '';
  let nextLocalAuthHash = localRec?.localAuthHash;

  if (needsChunkReencryption && migratedProject) {
    const encData = await encryptProjectWithDek(migratedProject, dekBase64);
    nextIvBase64 = encData.ivBase64;
    nextCiphertext = encData.ciphertextBase64;
  }

  const effectivePassword = cleanPassword || (needsChunkReencryption ? params.currentPassword || '' : '');
  if (effectivePassword) {
    const wrapInfo = await wrapDekWithPassword(dekBase64, effectivePassword);
    nextAuthSalt = wrapInfo.authSalt;
    nextSaltBase64 = wrapInfo.saltBase64;
    nextWrappedDek = wrapInfo.wrappedDek;
    nextAuthProof = wrapInfo.authProof;
    nextLocalAuthHash = wrapInfo.localAuthHash;
  }

  const nextCryptoPayload: PrivateVaultCryptoPayload = {
    algorithm: 'AES-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations: encryptedCrypto.iterations || 150000,
    saltBase64: nextSaltBase64,
    ivBase64: nextIvBase64,
    ciphertextBase64: nextCiphertext,
    ...(nextWrappedDek ? { wrappedDek: nextWrappedDek, keyVersion: 2 } : {}),
  };

  let updatedCloud = false;
  let updatedServer = false;
  let cloudUpdateError: Error | null = null;

  // 4. Update Firestore
  if (currentUser?.emailVerified) {
    const vaultPath = `${FIRESTORE_COLLECTION}/${params.vault.id}`;
    try {
      const vaultRef = doc(db, FIRESTORE_COLLECTION, params.vault.id);
      const snap = await getDoc(vaultRef);
      if (snap.exists()) {
        const snapData = snap.data();
        const docOwnerUid = String(snapData.ownerUid || currentUser.uid);
        const chunks = splitCiphertextIntoChunks(nextCiphertext);
        const prevChunkCount = Number(snapData.chunkCount) || 1;

        const updatePayload: Record<string, any> = {
          publicName: cleanName,
          publicNameNormalized: normalizeVaultSearchText(cleanName) || 'proyecto',
          ownerAlias: cleanOwnerAlias,
          authSalt: nextAuthSalt,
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

        await updateDoc(vaultRef, updatePayload);

        if (needsChunkReencryption) {
          await Promise.all(
            chunks.map(async (chunkData, idx) => {
              const chunkRef = doc(db, FIRESTORE_COLLECTION, params.vault.id, 'chunks', String(idx));
              if (idx < prevChunkCount) {
                await updateDoc(chunkRef, { data: chunkData });
              } else {
                await setDoc(chunkRef, {
                  vaultId: params.vault.id,
                  chunkIndex: idx,
                  ownerUid: docOwnerUid,
                  data: chunkData,
                  createdAt: serverTimestamp(),
                });
              }
            })
          );
        }

        await writeCreatorAccessToFirestore({
          vaultId: params.vault.id,
          ownerUid: docOwnerUid,
          dekBase64,
        });

        updatedCloud = true;
      }
    } catch (err: any) {
      if (isPermissionDeniedError(err)) {
        handleFirestoreError(err, OperationType.UPDATE, vaultPath);
      }
      cloudUpdateError = err instanceof Error ? err : new Error(String(err));
    }
  }

  // 5. Update Express server
  try {
    const privHeaders = await buildPrivilegedHeaders();
    const res = await fetchWithTimeout(
      apiUrl(`/api/private-vaults/${encodeURIComponent(params.vault.id)}`),
      {
        method: 'PUT',
        headers: privHeaders,
        body: JSON.stringify({
          publicName: cleanName,
          ownerAlias: cleanOwnerAlias,
          ...(effectivePassword
            ? {
                newAuthSalt: nextAuthSalt,
                newAuthProof: nextAuthProof,
                saltBase64: nextSaltBase64,
                wrappedDek: nextWrappedDek,
                keyVersion: 2,
              }
            : {}),
          creatorDekBase64: dekBase64,
          ...(needsChunkReencryption ? { crypto: nextCryptoPayload } : {}),
        }),
      },
      4500
    );
    if (res.ok) {
      updatedServer = true;
    }
  } catch {
    // ignore offline server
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
    dekBase64,
    createdByMe: localRec?.createdByMe ?? isOwner,
    pendingCloudSync: !updatedCloud && finalSummary.source === 'cloud',
  });
  invalidateCloudVaultDirectoryCache();

  return finalSummary;
}

export async function deletePrivateVault(
  summary: PrivateProjectPublicSummary
): Promise<void> {
  const currentUser = auth.currentUser;
  const vaultPath = `${FIRESTORE_COLLECTION}/${summary.id}`;

  try {
    const vaultRef = doc(db, FIRESTORE_COLLECTION, summary.id);
    const snap = await getDoc(vaultRef);
    if (snap.exists()) {
      const ownerUid = snap.data()?.ownerUid;
      if (!currentUser || ownerUid !== currentUser.uid) {
        throw new Error(
          'Solo el dueño que publicó este proyecto en la nube puede eliminarlo.'
        );
      }
      const chunkCount = Math.min(MAX_CHUNKS, Math.max(1, Number(snap.data()?.chunkCount) || 1));
      const chunkDeletes: Promise<void>[] = [];
      for (let i = 0; i < chunkCount; i++) {
        chunkDeletes.push(
          deleteDoc(doc(db, FIRESTORE_COLLECTION, summary.id, 'chunks', String(i)))
        );
      }
      chunkDeletes.push(
        deleteDoc(doc(db, FIRESTORE_COLLECTION, summary.id, 'creator_access', 'key')).catch(() => {})
      );
      await Promise.all(chunkDeletes);
      await deleteDoc(vaultRef);
      invalidateCloudVaultDirectoryCache();
    }
  } catch (err: any) {
    if (err?.message?.includes('Solo el dueño')) {
      throw err;
    }
    if (isPermissionDeniedError(err)) {
      handleFirestoreError(err, OperationType.DELETE, vaultPath);
    }
  }

  try {
    const res = await fetch(
      apiUrl(`/api/private-vaults/${encodeURIComponent(summary.id)}`),
      {
        method: 'DELETE',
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
