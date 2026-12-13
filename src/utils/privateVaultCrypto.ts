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

function randomBytes(length: number): Uint8Array {
  const buf = new Uint8Array(length);
  window.crypto.getRandomValues(buf);
  return buf;
}

async function importPasswordKey(password: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  return window.crypto.subtle.importKey(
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
  return window.crypto.subtle.deriveKey(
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
  const bits = await window.crypto.subtle.deriveBits(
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
  const digest = await window.crypto.subtle.digest('SHA-256', encoder.encode(value));
  return toBase64(new Uint8Array(digest));
}

/**
 * Encrypts the complete JD studio project (2D animation frames, layers, brushes,
 * audio, nodes, or drawing artwork) using AES-GCM-256 derived from the password.
 */
export async function encryptProjectWithPassword(
  project: Project,
  password: string,
  existingAuthSalt?: string
): Promise<{
  cryptoPayload: PrivateVaultCryptoPayload;
  authSalt: string;
  authProof: string;
  localAuthHash: string;
}> {
  if (!window.crypto?.subtle) {
    throw new Error('Tu navegador no soporta cifrado Web Crypto AES-GCM seguro.');
  }

  const encSalt = randomBytes(16);
  const iv = randomBytes(12);
  const authSalt = existingAuthSalt || toBase64(randomBytes(16));

  const aesKey = await deriveAesGcmKey(password, encSalt, PBKDF2_ITERATIONS, ['encrypt']);
  const encoder = new TextEncoder();
  const plaintext = encoder.encode(JSON.stringify(project));

  const encryptedBuf = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    aesKey,
    plaintext
  );

  const authProof = await deriveAuthProof(password, authSalt, PBKDF2_ITERATIONS);
  const localAuthHash = await sha256Base64(`local-verify:${authSalt}:${authProof}`);

  return {
    cryptoPayload: {
      algorithm: 'AES-GCM',
      kdf: 'PBKDF2-SHA256',
      iterations: PBKDF2_ITERATIONS,
      saltBase64: toBase64(encSalt),
      ivBase64: toBase64(iv),
      ciphertextBase64: toBase64(new Uint8Array(encryptedBuf)),
    },
    authSalt,
    authProof,
    localAuthHash,
  };
}

/**
 * Decrypts a private project folder payload using the creator's password.
 * Throws if password is incorrect (AES-GCM authentication tag fails).
 */
export async function decryptProjectWithPassword(
  cryptoPayload: PrivateVaultCryptoPayload,
  password: string
): Promise<Project> {
  if (!window.crypto?.subtle) {
    throw new Error('Tu navegador no soporta descifrado Web Crypto AES-GCM.');
  }

  const salt = fromBase64(cryptoPayload.saltBase64);
  const iv = fromBase64(cryptoPayload.ivBase64);
  const ciphertext = fromBase64(cryptoPayload.ciphertextBase64);
  const iterations = Math.max(10000, Number(cryptoPayload.iterations) || PBKDF2_ITERATIONS);

  const aesKey = await deriveAesGcmKey(password, salt, iterations, ['decrypt']);

  try {
    const decryptedBuf = await window.crypto.subtle.decrypt(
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
    return parsed;
  } catch {
    throw new Error('Contraseña incorrecta. No se pudo descifrar el proyecto remoto cifrado.');
  }
}

export function loadLocalPrivateVaults(): PrivateProjectVaultRecord[] {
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
  try {
    localStorage.setItem(LOCAL_PRIVATE_VAULTS_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function upsertLocalPrivateVault(record: PrivateProjectVaultRecord): void {
  const existing = loadLocalPrivateVaults();
  const idx = existing.findIndex((r) => r.id === record.id);
  if (idx >= 0) {
    existing[idx] = record;
  } else {
    existing.unshift(record);
  }
  saveLocalPrivateVaults(existing);
  void savePrivateVaultToDevice(record);
}

export async function upsertLocalPrivateVaultAsync(
  record: PrivateProjectVaultRecord
): Promise<void> {
  const existing = loadLocalPrivateVaults();
  const idx = existing.findIndex((r) => r.id === record.id);
  if (idx >= 0) {
    existing[idx] = record;
  } else {
    existing.unshift(record);
  }
  saveLocalPrivateVaults(existing);
  await savePrivateVaultToDevice(record);
}

export function removeLocalPrivateVault(vaultId: string): void {
  const existing = loadLocalPrivateVaults();
  saveLocalPrivateVaults(existing.filter((r) => r.id !== vaultId));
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
    algorithm: record.algorithm,
    kdf: record.kdf,
    iterations: record.iterations,
    saltBase64: record.saltBase64,
    ivBase64: record.ivBase64,
    source: record.source,
  };
}
