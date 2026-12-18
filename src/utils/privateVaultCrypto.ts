import {
  PrivateProjectPublicSummary,
  PrivateProjectVaultRecord,
  PrivateVaultCryptoPayload,
  Project,
} from '../types/animation';
import {
  deletePrivateVaultFromDevice,
  savePrivateVaultToDevice,
} from './deviceStorage';

const PBKDF2_ITERATIONS = 150000;
const LOCAL_PRIVATE_VAULTS_KEY = 'jdstudio_private_vaults_v1';
const DEVICE_OWNER_SECRET_KEY = 'jdstudio_device_owner_secret_v1';
const OWNED_VAULT_IDS_KEY = 'jdstudio_owned_vault_ids_v1';

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function getWebCrypto(): Crypto {
  const c = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (!c?.subtle) {
    throw new Error('Tu navegador no soporta cifrado Web Crypto AES-GCM seguro.');
  }
  return c;
}

function randomBytes(length: number): Uint8Array {
  const buf = new Uint8Array(length);
  getWebCrypto().getRandomValues(buf);
  return buf;
}

async function importPasswordKey(password: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  return getWebCrypto().subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveKey', 'deriveBits']
  );
}

async function deriveAesGcmKey(
  password: string,
  salt: Uint8Array,
  iterations: number,
  usage: ('encrypt' | 'decrypt')[]
): Promise<CryptoKey> {
  const baseKey = await importPasswordKey(password);
  return getWebCrypto().subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: toArrayBuffer(salt),
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    usage
  );
}

async function importRawAesGcmKey(
  rawKeyBytes: Uint8Array,
  usage: ('encrypt' | 'decrypt')[]
): Promise<CryptoKey> {
  return getWebCrypto().subtle.importKey(
    'raw',
    toArrayBuffer(rawKeyBytes),
    { name: 'AES-GCM', length: 256 },
    false,
    usage
  );
}

export function generateDekBase64(): string {
  return toBase64(randomBytes(32));
}

/**
 * Derives an authentication proof from the creator password and public authSalt.
 * This proof is sent to the server for password verification without exposing
 * the plaintext password or the AES-GCM encryption key.
 */
export async function deriveAuthProof(
  password: string,
  authSaltBase64: string,
  iterations: number = PBKDF2_ITERATIONS
): Promise<string> {
  const baseKey = await importPasswordKey(`auth-proof:${password}`);
  const salt = fromBase64(authSaltBase64);
  const bits = await getWebCrypto().subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: toArrayBuffer(salt),
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    256
  );
  return toBase64(new Uint8Array(bits));
}

export async function sha256Base64(value: string): Promise<string> {
  const encoder = new TextEncoder();
  const digest = await getWebCrypto().subtle.digest('SHA-256', encoder.encode(value));
  return toBase64(new Uint8Array(digest));
}

export function getOrCreateDeviceOwnerSecret(): string {
  if (typeof window === 'undefined') return '';
  try {
    const existing = window.localStorage.getItem(DEVICE_OWNER_SECRET_KEY);
    if (existing && existing.length >= 16) return existing;
    const generated = toBase64(randomBytes(24));
    window.localStorage.setItem(DEVICE_OWNER_SECRET_KEY, generated);
    return generated;
  } catch {
    return '';
  }
}

export async function getDeviceOwnerHash(): Promise<string> {
  const secret = getOrCreateDeviceOwnerSecret();
  if (!secret) return '';
  return sha256Base64(`owner-device:${secret}`);
}

export function loadOwnedVaultIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(OWNED_VAULT_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return [];
  }
}

export function rememberOwnedVaultId(vaultId: string): void {
  if (typeof window === 'undefined' || !vaultId) return;
  try {
    const current = loadOwnedVaultIds();
    if (!current.includes(vaultId)) {
      window.localStorage.setItem(
        OWNED_VAULT_IDS_KEY,
        JSON.stringify([vaultId, ...current].slice(0, 200))
      );
    }
  } catch {
    // ignore storage quota failures
  }
}

export function forgetOwnedVaultId(vaultId: string): void {
  if (typeof window === 'undefined' || !vaultId) return;
  try {
    const current = loadOwnedVaultIds();
    window.localStorage.setItem(
      OWNED_VAULT_IDS_KEY,
      JSON.stringify(current.filter((id) => id !== vaultId))
    );
  } catch {
    // ignore
  }
}

export function isLocallyOwnedVaultId(vaultId: string): boolean {
  if (!vaultId) return false;
  if (loadOwnedVaultIds().includes(vaultId)) return true;
  const localRec = loadLocalPrivateVaults().find((r) => r.id === vaultId);
  return Boolean(localRec?.createdByMe);
}

export async function wrapDekWithPassword(
  dekBase64: string,
  password: string,
  existingAuthSalt?: string
): Promise<{
  wrappedDek: string;
  saltBase64: string;
  authSalt: string;
  authProof: string;
  localAuthHash: string;
  iterations: number;
}> {
  const webCrypto = getWebCrypto();
  const wrapSalt = randomBytes(16);
  const wrapIv = randomBytes(12);
  const authSalt = existingAuthSalt || toBase64(randomBytes(16));
  const kek = await deriveAesGcmKey(password, wrapSalt, PBKDF2_ITERATIONS, ['encrypt']);
  const dekBytes = fromBase64(dekBase64);

  const wrappedBuf = await webCrypto.subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(wrapIv) },
    kek,
    toArrayBuffer(dekBytes)
  );

  const wrappedDek = `v2:${toBase64(wrapIv)}:${toBase64(new Uint8Array(wrappedBuf))}`;
  const authProof = await deriveAuthProof(password, authSalt, PBKDF2_ITERATIONS);
  const localAuthHash = await sha256Base64(`local-verify:${authSalt}:${authProof}`);

  return {
    wrappedDek,
    saltBase64: toBase64(wrapSalt),
    authSalt,
    authProof,
    localAuthHash,
    iterations: PBKDF2_ITERATIONS,
  };
}

export async function unwrapDekWithPassword(
  wrappedDek: string,
  password: string,
  saltBase64: string,
  iterations: number = PBKDF2_ITERATIONS
): Promise<string> {
  const webCrypto = getWebCrypto();
  const parts = wrappedDek.split(':');
  if (parts.length !== 3 || parts[0] !== 'v2') {
    throw new Error('Formato de clave cifrada inválido.');
  }
  const wrapIv = fromBase64(parts[1]);
  const wrappedBytes = fromBase64(parts[2]);
  const salt = fromBase64(saltBase64);
  const safeIterations = Math.max(10000, Number(iterations) || PBKDF2_ITERATIONS);

  const kek = await deriveAesGcmKey(password, salt, safeIterations, ['decrypt']);
  try {
    const rawDekBuf = await webCrypto.subtle.decrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(wrapIv) },
      kek,
      toArrayBuffer(wrappedBytes)
    );
    return toBase64(new Uint8Array(rawDekBuf));
  } catch {
    throw new Error('Contraseña incorrecta. No se pudo descifrar el proyecto remoto cifrado.');
  }
}

export async function encryptProjectWithDek(
  project: Project,
  dekBase64: string
): Promise<{
  ivBase64: string;
  ciphertextBase64: string;
}> {
  const webCrypto = getWebCrypto();
  const iv = randomBytes(12);
  const dekBytes = fromBase64(dekBase64);
  const aesKey = await importRawAesGcmKey(dekBytes, ['encrypt']);
  const plaintext = new TextEncoder().encode(JSON.stringify(project));
  const encryptedBuf = await webCrypto.subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    aesKey,
    plaintext
  );
  return {
    ivBase64: toBase64(iv),
    ciphertextBase64: toBase64(new Uint8Array(encryptedBuf)),
  };
}

export async function decryptProjectWithDek(
  ciphertextBase64: string,
  ivBase64: string,
  dekBase64: string
): Promise<Project> {
  const webCrypto = getWebCrypto();
  const iv = fromBase64(ivBase64);
  const ciphertext = fromBase64(ciphertextBase64);
  const dekBytes = fromBase64(dekBase64);
  const aesKey = await importRawAesGcmKey(dekBytes, ['decrypt']);

  try {
    const decryptedBuf = await webCrypto.subtle.decrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(iv) },
      aesKey,
      toArrayBuffer(ciphertext)
    );
    const jsonText = new TextDecoder().decode(decryptedBuf);
    const parsed = JSON.parse(jsonText) as Project;
    if (!parsed || typeof parsed.width !== 'number' || !Array.isArray(parsed.frames)) {
      throw new Error('Estructura de proyecto descifrado inválida.');
    }
    return parsed;
  } catch {
    throw new Error('No se pudo descifrar el contenido del proyecto con la clave de acceso.');
  }
}

export async function encryptStringWithDek(
  plaintext: string,
  dekBase64: string
): Promise<{ ivBase64: string; ciphertextBase64: string }> {
  const webCrypto = getWebCrypto();
  const iv = randomBytes(12);
  const dekBytes = fromBase64(dekBase64);
  const aesKey = await importRawAesGcmKey(dekBytes, ['encrypt']);
  const bytes = new TextEncoder().encode(plaintext);
  const encryptedBuf = await webCrypto.subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    aesKey,
    bytes
  );
  return {
    ivBase64: toBase64(iv),
    ciphertextBase64: toBase64(new Uint8Array(encryptedBuf)),
  };
}

export async function decryptStringWithDek(
  ciphertextBase64: string,
  ivBase64: string,
  dekBase64: string
): Promise<string> {
  const webCrypto = getWebCrypto();
  const iv = fromBase64(ivBase64);
  const ciphertext = fromBase64(ciphertextBase64);
  const dekBytes = fromBase64(dekBase64);
  const aesKey = await importRawAesGcmKey(dekBytes, ['decrypt']);
  const decryptedBuf = await webCrypto.subtle.decrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    aesKey,
    toArrayBuffer(ciphertext)
  );
  return new TextDecoder().decode(decryptedBuf);
}

export async function encryptJsonWithDek<T>(
  value: T,
  dekBase64: string
): Promise<{ ivBase64: string; ciphertextBase64: string }> {
  return encryptStringWithDek(JSON.stringify(value), dekBase64);
}

export async function decryptJsonWithDek<T>(
  ciphertextBase64: string,
  ivBase64: string,
  dekBase64: string
): Promise<T> {
  const text = await decryptStringWithDek(ciphertextBase64, ivBase64, dekBase64);
  return JSON.parse(text) as T;
}

export async function deriveLegacyDekBase64(
  password: string,
  saltBase64: string,
  iterations: number = PBKDF2_ITERATIONS
): Promise<string> {
  const baseKey = await importPasswordKey(password);
  const salt = fromBase64(saltBase64);
  const safeIterations = Math.max(10000, Number(iterations) || PBKDF2_ITERATIONS);
  const bits = await getWebCrypto().subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: toArrayBuffer(salt),
      iterations: safeIterations,
      hash: 'SHA-256',
    },
    baseKey,
    256
  );
  return toBase64(new Uint8Array(bits));
}

/**
 * Encrypts the complete JD studio project using v2 DEK envelope AES-GCM-256.
 */
export async function encryptProjectWithPassword(
  project: Project,
  password: string,
  existingAuthSalt?: string,
  existingDekBase64?: string
): Promise<{
  cryptoPayload: PrivateVaultCryptoPayload;
  authSalt: string;
  authProof: string;
  localAuthHash: string;
  dekBase64: string;
}> {
  getWebCrypto();

  const dekBase64 = existingDekBase64 || generateDekBase64();
  const [{ ivBase64, ciphertextBase64 }, wrapInfo] = await Promise.all([
    encryptProjectWithDek(project, dekBase64),
    wrapDekWithPassword(dekBase64, password, existingAuthSalt),
  ]);

  return {
    cryptoPayload: {
      algorithm: 'AES-GCM',
      kdf: 'PBKDF2-SHA256',
      iterations: wrapInfo.iterations,
      saltBase64: wrapInfo.saltBase64,
      ivBase64,
      ciphertextBase64,
      wrappedDek: wrapInfo.wrappedDek,
      keyVersion: 2,
    },
    authSalt: wrapInfo.authSalt,
    authProof: wrapInfo.authProof,
    localAuthHash: wrapInfo.localAuthHash,
    dekBase64,
  };
}

/**
 * Decrypts a private project folder payload (supporting both v2 DEK envelope and legacy v1).
 */
export async function decryptProjectAndDekWithPassword(
  cryptoPayload: PrivateVaultCryptoPayload,
  password: string
): Promise<{ project: Project; dekBase64?: string }> {
  const webCrypto = getWebCrypto();

  if (cryptoPayload.wrappedDek && cryptoPayload.wrappedDek.startsWith('v2:')) {
    const dekBase64 = await unwrapDekWithPassword(
      cryptoPayload.wrappedDek,
      password,
      cryptoPayload.saltBase64,
      cryptoPayload.iterations || PBKDF2_ITERATIONS
    );
    const project = await decryptProjectWithDek(
      cryptoPayload.ciphertextBase64,
      cryptoPayload.ivBase64,
      dekBase64
    );
    return { project, dekBase64 };
  }

  // Legacy v1 direct PBKDF2 decryption
  const salt = fromBase64(cryptoPayload.saltBase64);
  const iv = fromBase64(cryptoPayload.ivBase64);
  const ciphertext = fromBase64(cryptoPayload.ciphertextBase64);
  const iterations = Math.max(10000, Number(cryptoPayload.iterations) || PBKDF2_ITERATIONS);

  const aesKey = await deriveAesGcmKey(password, salt, iterations, ['decrypt']);

  try {
    const decryptedBuf = await webCrypto.subtle.decrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(iv) },
      aesKey,
      toArrayBuffer(ciphertext)
    );
    const decoder = new TextDecoder();
    const jsonText = decoder.decode(decryptedBuf);
    const parsed = JSON.parse(jsonText) as Project;
    if (!parsed || typeof parsed.width !== 'number' || !Array.isArray(parsed.frames)) {
      throw new Error('Estructura de proyecto descifrado inválida.');
    }
    return { project: parsed };
  } catch {
    throw new Error('Contraseña incorrecta. No se pudo descifrar el proyecto remoto cifrado.');
  }
}

export async function decryptProjectWithPassword(
  cryptoPayload: PrivateVaultCryptoPayload,
  password: string
): Promise<Project> {
  const { project } = await decryptProjectAndDekWithPassword(cryptoPayload, password);
  return project;
}

export function loadLocalPrivateVaults(): PrivateProjectVaultRecord[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_PRIVATE_VAULTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.publicName === 'string' &&
        item.crypto &&
        typeof item.crypto.ciphertextBase64 === 'string'
    );
  } catch {
    return [];
  }
}

export function saveLocalPrivateVaults(records: PrivateProjectVaultRecord[]): void {
  if (typeof localStorage === 'undefined') return;
  const sorted = [...records].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  for (let count = sorted.length; count >= 0; count--) {
    try {
      const slice = sorted.slice(0, count);
      localStorage.setItem(LOCAL_PRIVATE_VAULTS_KEY, JSON.stringify(slice));
      return;
    } catch {
      // Drop oldest localStorage mirrors on quota pressure (IndexedDB retains full history)
    }
  }
}

export function upsertLocalPrivateVault(record: PrivateProjectVaultRecord): void {
  const existing = loadLocalPrivateVaults();
  const idx = existing.findIndex((r) => r.id === record.id);
  const merged =
    idx >= 0
      ? {
          ...existing[idx],
          ...record,
          dekBase64: record.dekBase64 || existing[idx].dekBase64,
          createdByMe: record.createdByMe ?? existing[idx].createdByMe,
        }
      : record;
  if (idx >= 0) {
    existing[idx] = merged;
  } else {
    existing.unshift(merged);
  }
  saveLocalPrivateVaults(existing);
  void savePrivateVaultToDevice(merged);
}

export async function upsertLocalPrivateVaultAsync(
  record: PrivateProjectVaultRecord
): Promise<void> {
  const existing = loadLocalPrivateVaults();
  const idx = existing.findIndex((r) => r.id === record.id);
  const merged =
    idx >= 0
      ? {
          ...existing[idx],
          ...record,
          dekBase64: record.dekBase64 || existing[idx].dekBase64,
          createdByMe: record.createdByMe ?? existing[idx].createdByMe,
        }
      : record;
  if (idx >= 0) {
    existing[idx] = merged;
  } else {
    existing.unshift(merged);
  }
  saveLocalPrivateVaults(existing);
  await savePrivateVaultToDevice(merged);
}

export function removeLocalPrivateVault(vaultId: string): void {
  const existing = loadLocalPrivateVaults();
  saveLocalPrivateVaults(existing.filter((r) => r.id !== vaultId));
  forgetOwnedVaultId(vaultId);
  void deletePrivateVaultFromDevice(vaultId);
}

export function toPublicVaultSummary(
  record: PrivateProjectVaultRecord
): PrivateProjectPublicSummary {
  return {
    id: record.id,
    publicName: record.publicName,
    ownerAlias: record.ownerAlias,
    ownerUid: record.ownerUid,
    mode: record.mode,
    width: record.width,
    height: record.height,
    fps: record.fps,
    frameCount: record.frameCount,
    layerCount: record.layerCount,
    authSalt: record.authSalt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    chunkCount: record.chunkCount,
    algorithm: record.algorithm || record.crypto?.algorithm,
    kdf: record.kdf || record.crypto?.kdf,
    iterations: record.iterations || record.crypto?.iterations,
    saltBase64: record.saltBase64 || record.crypto?.saltBase64,
    ivBase64: record.ivBase64 || record.crypto?.ivBase64,
    wrappedDek: record.wrappedDek || record.crypto?.wrappedDek,
    keyVersion: record.keyVersion || record.crypto?.keyVersion,
    source: record.source,
  };
}
