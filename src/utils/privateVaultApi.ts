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
  decryptProjectWithPassword,
  deriveAuthProof,
  encryptProjectWithPassword,
  loadLocalPrivateVaults,
  removeLocalPrivateVault,
  sha256Base64,
  toPublicVaultSummary,
  upsertLocalPrivateVault,
  upsertLocalPrivateVaultAsync,
} from './privateVaultCrypto';
import { apiUrl } from './apiBase';
import { syncPrivateVaultsFromDevice } from './deviceStorage';
import { auth, db, handleFirestoreError, OperationType } from './firebaseClient';

const FIRESTORE_COLLECTION = 'private_vaults';
const CHUNK_CHAR_LIMIT = 600000;
const MAX_CHUNKS = 50;
const DIRECTORY_CACHE_TTL_MS = 12000;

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
    algorithm: docData.algorithm === 'AES-GCM' ? 'AES-GCM' : 'AES-GCM',
    kdf: docData.kdf === 'PBKDF2-SHA256' ? 'PBKDF2-SHA256' : 'PBKDF2-SHA256',
    iterations: Number(docData.iterations) || 150000,
    saltBase64: typeof docData.saltBase64 === 'string' ? docData.saltBase64 : undefined,
    ivBase64: typeof docData.ivBase64 === 'string' ? docData.ivBase64 : undefined,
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

  const { cryptoPayload, authSalt, authProof, localAuthHash } =
    await encryptProjectWithPassword(normalizedProject, params.password);

  const clientId = `pv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const mode: 'animation' | 'drawing' =
    normalizedProject.mode === 'drawing' ? 'drawing' : 'animation';
  const currentUser = auth.currentUser;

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
    const res = await fetch(apiUrl('/api/private-vaults'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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
  };
  upsertLocalPrivateVault(encryptedRecord);

  return {
    summary: finalSummary,
    session: {
      vaultId: finalSummary.id,
      publicName: finalSummary.publicName,
      ownerAlias: finalSummary.ownerAlias,
      password: params.password,
      authSalt,
      authProof,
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
  });

  const updated: PrivateProjectVaultRecord = {
    ...localRec,
    ownerUid: currentUser.uid,
    source: 'cloud',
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
      saltBase64: resolvedSummary.saltBase64 || '',
      ivBase64: resolvedSummary.ivBase64 || '',
      ciphertextBase64,
    };

    if (!cryptoPayload.saltBase64 || !cryptoPayload.ivBase64 || !cryptoPayload.ciphertextBase64) {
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

  // Prefer newer unsynced local encrypted edits (e.g. saved offline or by non-owner)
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

  // AES-GCM authenticated decryption verifies password strictly
  const decryptedProject = await decryptProjectWithPassword(encryptedCrypto, password);

  // Sync encrypted local backup cleanly
  const localAuthHash = await sha256Base64(`local-verify:${resolvedSummary.authSalt}:${authProof}`);
  await upsertLocalPrivateVaultAsync({
    ...resolvedSummary,
    crypto: encryptedCrypto,
    localAuthHash,
    pendingCloudSync: Boolean(localRec?.pendingCloudSync && resolvedSummary.source !== 'cloud'),
  });

  return {
    vaultId: resolvedSummary.id,
    publicName: resolvedSummary.publicName,
    ownerAlias: resolvedSummary.ownerAlias,
    password,
    authSalt: resolvedSummary.authSalt,
    authProof,
    project: decryptedProject,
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

  const { cryptoPayload, localAuthHash } = await encryptProjectWithPassword(
    projectToPersist,
    session.password,
    session.authSalt
  );

  const mode: 'animation' | 'drawing' =
    projectToPersist.mode === 'drawing' ? 'drawing' : 'animation';
  const clampedWidth = Math.max(128, Math.min(4096, Math.round(Number(projectToPersist.width) || 1080)));
  const clampedHeight = Math.max(128, Math.min(4096, Math.round(Number(projectToPersist.height) || 1920)));
  const clampedFps = Math.max(1, Math.min(60, Math.round(Number(projectToPersist.fps) || 12)));
  const clampedFrameCount = Math.max(1, Math.min(5000, projectToPersist.frames.length || 1));
  const clampedLayerCount = Math.max(1, Math.min(200, projectToPersist.layers.length || 1));

  const now = Date.now();
  const currentUser = auth.currentUser;

  const updatedSummary: PrivateProjectPublicSummary = {
    id: session.vaultId,
    publicName: session.publicName,
    ownerAlias: session.ownerAlias,
    ownerUid: currentUser?.uid,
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
    source: 'local',
  };

  // 0. Always persist the encrypted copy locally on the device FIRST so edits are never lost.
  await upsertLocalPrivateVaultAsync({
    ...updatedSummary,
    crypto: cryptoPayload,
    localAuthHash,
    pendingCloudSync: true,
  });
  invalidateCloudVaultDirectoryCache();

  let syncedToCloud = false;
  let syncedToServer = false;

  // 1. Update Firestore if signed-in owner owns this cloud document (bounded timeout)
  if (currentUser && currentUser.emailVerified) {
    try {
      await withTimeout(
        (async () => {
          const vaultRef = doc(db, FIRESTORE_COLLECTION, session.vaultId);
          const snap = await getDoc(vaultRef);
          if (snap.exists() && snap.data()?.ownerUid === currentUser.uid) {
            const prevChunkCount = Number(snap.data()?.chunkCount) || 1;
            const chunks = splitCiphertextIntoChunks(cryptoPayload.ciphertextBase64);
            await updateDoc(vaultRef, {
              publicName: session.publicName,
              publicNameNormalized: normalizeVaultSearchText(session.publicName) || 'proyecto',
              ownerAlias: session.ownerAlias || '',
              isSearchable: true,
              mode,
              width: clampedWidth,
              height: clampedHeight,
              fps: clampedFps,
              frameCount: clampedFrameCount,
              layerCount: clampedLayerCount,
              saltBase64: cryptoPayload.saltBase64,
              ivBase64: cryptoPayload.ivBase64,
              chunkCount: chunks.length,
              searchTokens: buildSearchTokens(session.publicName, session.ownerAlias),
              updatedAt: serverTimestamp(),
            });

            await Promise.all(
              chunks.map(async (chunkData, idx) => {
                const chunkRef = doc(db, FIRESTORE_COLLECTION, session.vaultId, 'chunks', String(idx));
                if (idx < prevChunkCount) {
                  await updateDoc(chunkRef, { data: chunkData });
                } else {
                  await setDoc(chunkRef, {
                    vaultId: session.vaultId,
                    chunkIndex: idx,
                    ownerUid: currentUser.uid,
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

  // 2. Update Express server vault (with bounded timeout; recreate if server restarted cleanly)
  try {
    const res = await fetchWithTimeout(
      apiUrl(`/api/private-vaults/${encodeURIComponent(session.vaultId)}`),
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.authProof}`,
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
    } else if (res.status === 404) {
      const createRes = await fetchWithTimeout(
        apiUrl('/api/private-vaults'),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: session.vaultId,
            publicName: session.publicName,
            ownerAlias: session.ownerAlias,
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
    pendingCloudSync: !(syncedToCloud || (syncedToServer && !currentUser)),
  });
  invalidateCloudVaultDirectoryCache();

  return updatedSummary;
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
