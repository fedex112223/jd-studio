import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  where,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
  syncFirebaseAuthDisplayName,
} from './firebaseClient';

// Constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const PROFILE_DISPLAY_NAME_MAX_LENGTH = 40;
export const PROFILE_USERNAME_MIN_LENGTH = 3;
export const PROFILE_USERNAME_MAX_LENGTH = 24;
export const PROFILE_USERNAME_PATTERN = /^[a-z0-9][a-z0-9._]{1,22}[a-z0-9]$/;
export const PROFILE_BIO_MAX_LENGTH = 160;
export const PROFILE_AVATAR_HTTPS_MAX_LENGTH = 500;
export const PROFILE_AVATAR_DATA_MAX_LENGTH = 90000;
export const PROFILE_AVATAR_TARGET_LENGTH = 38000;
export const PROFILE_UID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
export const FOLLOW_LIST_LIMIT = 80;
export const MAX_AVATAR_FILE_BYTES = 12 * 1024 * 1024;

export interface PublicProfile {
  uid: string;
  displayName: string;
  username: string;
  bio: string;
  avatarUrl: string;
  isPublic: boolean;
  followersCount: number;
  followingCount: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ProfileAuthUser {
  uid: string;
  displayName?: string | null;
  photoURL?: string | null;
  emailVerified?: boolean;
}

export interface UsernameCheckResult {
  valid: boolean;
  available: boolean;
  normalized: string;
  reason?: string;
}

export interface FollowToggleResult {
  following: boolean;
  targetFollowersCount: number;
  myFollowingCount: number;
  targetProfileMissing?: boolean;
}

const PROFILES_COLLECTION = 'public_profiles';
const USERNAMES_COLLECTION = 'usernames';
const FOLLOWERS_SUBCOLLECTION = 'followers';
const FOLLOWING_SUBCOLLECTION = 'following';
const PROFILE_CACHE_MAX = 200;

const profileCache = new Map<string, PublicProfile | null>();
const profileInFlight = new Map<string, Promise<PublicProfile | null>>();
const followLocks = new Map<string, Promise<FollowToggleResult>>();
const profileListeners = new Map<string, Set<(profile: PublicProfile | null) => void>>();

function notifyProfileListeners(uid: string, profile: PublicProfile | null): void {
  const bucket = profileListeners.get(uid);
  if (!bucket || bucket.size === 0) return;
  bucket.forEach((listener) => {
    try {
      listener(profile);
    } catch {
      // ignore subscriber errors
    }
  });
}

function cacheProfile(uid: string, profile: PublicProfile | null): void {
  if (profileCache.has(uid)) {
    profileCache.delete(uid);
  }
  profileCache.set(uid, profile);
  while (profileCache.size > PROFILE_CACHE_MAX) {
    const oldest = profileCache.keys().next().value;
    if (oldest === undefined) break;
    profileCache.delete(oldest);
  }
  notifyProfileListeners(uid, profile);
}

export function getCachedPublicProfile(uid: string): PublicProfile | null | undefined {
  return profileCache.get(uid);
}

export function subscribeProfileCache(
  uid: string,
  listener: (profile: PublicProfile | null) => void
): () => void {
  if (!uid || !PROFILE_UID_PATTERN.test(uid)) {
    return () => {};
  }
  let bucket = profileListeners.get(uid);
  if (!bucket) {
    bucket = new Set();
    profileListeners.set(uid, bucket);
  }
  bucket.add(listener);
  return () => {
    const current = profileListeners.get(uid);
    if (!current) return;
    current.delete(listener);
    if (current.size === 0) {
      profileListeners.delete(uid);
    }
  };
}

export function useMyPublicProfile(
  user: ProfileAuthUser | null | undefined,
  options?: { autoEnsure?: boolean }
): {
  profile: PublicProfile | null;
  loading: boolean;
  refresh: () => Promise<PublicProfile | null>;
} {
  const uid = user?.uid ?? '';
  const emailVerified = user?.emailVerified === true;
  const displayName = user?.displayName ?? null;
  const photoURL = user?.photoURL ?? null;
  const autoEnsure = options?.autoEnsure === true;

  const [profile, setProfile] = useState<PublicProfile | null>(() => {
    if (!uid) return null;
    return getCachedPublicProfile(uid) ?? null;
  });
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    if (!uid || !emailVerified || !PROFILE_UID_PATTERN.test(uid)) {
      setProfile(null);
      setLoading(false);
      return;
    }

    const cached = getCachedPublicProfile(uid);
    setProfile(cached ?? null);

    let active = true;
    const unsub = subscribeProfileCache(uid, (next) => {
      if (active) setProfile(next);
    });

    if (cached === undefined || (cached === null && autoEnsure)) {
      setLoading(true);
      const task = autoEnsure
        ? ensureUserPublicProfile({ uid, displayName, photoURL, emailVerified })
        : fetchPublicProfile(uid, false);
      task
        .then((res) => {
          if (active) setProfile(res);
        })
        .catch(() => {
          // leave cached value intact
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      setLoading(false);
    }

    return () => {
      active = false;
      unsub();
    };
  }, [uid, emailVerified, displayName, photoURL, autoEnsure]);

  const refresh = useCallback(async (): Promise<PublicProfile | null> => {
    if (!uid || !emailVerified || !PROFILE_UID_PATTERN.test(uid)) return null;
    setLoading(true);
    try {
      const next = autoEnsure
        ? await ensureUserPublicProfile({ uid, displayName, photoURL, emailVerified })
        : await fetchPublicProfile(uid, true);
      setProfile(next);
      return next;
    } finally {
      setLoading(false);
    }
  }, [uid, emailVerified, displayName, photoURL, autoEnsure]);

  return { profile, loading, refresh };
}

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (val && typeof (val as { toMillis?: unknown }).toMillis === 'function') {
    const ms = Number((val as { toMillis: () => number }).toMillis());
    if (Number.isFinite(ms)) return ms;
  }
  return Date.now();
}

export function normalizeUsernameInput(raw: string): string {
  return raw
    .trim()
    .replace(/^@+/, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, '')
    .replace(/\.{2,}/g, '.')
    .slice(0, PROFILE_USERNAME_MAX_LENGTH);
}

export function validateUsername(raw: string): {
  valid: boolean;
  normalized: string;
  reason?: string;
} {
  const normalized = normalizeUsernameInput(raw);
  if (normalized.length < PROFILE_USERNAME_MIN_LENGTH) {
    return {
      valid: false,
      normalized,
      reason: `Mínimo ${PROFILE_USERNAME_MIN_LENGTH} caracteres.`,
    };
  }
  if (normalized.length > PROFILE_USERNAME_MAX_LENGTH) {
    return {
      valid: false,
      normalized,
      reason: `Máximo ${PROFILE_USERNAME_MAX_LENGTH} caracteres.`,
    };
  }
  if (normalized.includes('..')) {
    return {
      valid: false,
      normalized,
      reason: 'No puede tener puntos seguidos.',
    };
  }
  if (!PROFILE_USERNAME_PATTERN.test(normalized)) {
    return {
      valid: false,
      normalized,
      reason: 'Empieza y termina con letra o número (solo a-z, 0-9, . y _).',
    };
  }
  return { valid: true, normalized };
}

export function sanitizeProfileAvatarUrl(url: unknown): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('https://') && trimmed.length <= PROFILE_AVATAR_HTTPS_MAX_LENGTH) {
    return trimmed;
  }
  if (
    trimmed.length <= PROFILE_AVATAR_DATA_MAX_LENGTH &&
    (trimmed.startsWith('data:image/webp;base64,') ||
      trimmed.startsWith('data:image/jpeg;base64,') ||
      trimmed.startsWith('data:image/png;base64,'))
  ) {
    return trimmed;
  }
  return '';
}

export function sanitizeDisplayName(raw: unknown, fallback = 'Creador JD'): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/\s+/g, ' ').trim().slice(0, PROFILE_DISPLAY_NAME_MAX_LENGTH);
  return cleaned || fallback;
}

export function sanitizeBio(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\r\n/g, '\n').trim().slice(0, PROFILE_BIO_MAX_LENGTH);
}

function docToPublicProfile(uid: string, d: Record<string, unknown>): PublicProfile | null {
  if (!d || typeof d.displayName !== 'string' || typeof d.username !== 'string') return null;
  const checked = validateUsername(d.username);
  if (!checked.valid) return null;
  return {
    uid: typeof d.uid === 'string' && PROFILE_UID_PATTERN.test(d.uid) ? d.uid : uid,
    displayName: sanitizeDisplayName(d.displayName),
    username: checked.normalized,
    bio: sanitizeBio(d.bio),
    avatarUrl: sanitizeProfileAvatarUrl(d.avatarUrl),
    isPublic: d.isPublic !== false,
    followersCount:
      typeof d.followersCount === 'number' && Number.isFinite(d.followersCount) && d.followersCount >= 0
        ? Math.round(d.followersCount)
        : 0,
    followingCount:
      typeof d.followingCount === 'number' && Number.isFinite(d.followingCount) && d.followingCount >= 0
        ? Math.round(d.followingCount)
        : 0,
    createdAtMs: toMillis(d.createdAt),
    updatedAtMs: toMillis(d.updatedAt),
  };
}

function buildDefaultUsernameCandidates(displayName: string, uid: string): string[] {
  const uidSlug = uid.toLowerCase().replace(/[^a-z0-9]/g, '');
  const baseRaw = normalizeUsernameInput(displayName.replace(/\s+/g, '_'))
    .replace(/^[._]+|[._]+$/g, '')
    .slice(0, 16);
  const candidates: string[] = [];
  const pushValid = (raw: string) => {
    const v = validateUsername(raw);
    if (v.valid && !candidates.includes(v.normalized)) {
      candidates.push(v.normalized);
    }
  };
  if (baseRaw.length >= 3) {
    pushValid(baseRaw);
    pushValid(`${baseRaw}_${uidSlug.slice(0, 3) || 'jd'}`);
    pushValid(`${baseRaw}_${uidSlug.slice(0, 6) || '2026'}`);
  }
  pushValid(`creador_${uidSlug.slice(0, 6) || 'jd1'}`);
  pushValid(`jd_${uidSlug.slice(0, 10) || Date.now().toString(36)}`);
  pushValid(`u${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`);
  return candidates;
}

export function compressImageElementToAvatar(
  img: HTMLImageElement,
  zoom = 1,
  offsetXRatio = 0,
  offsetYRatio = 0
): string {
  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;
  if (!natW || !natH) {
    throw new Error('No se pudo leer las dimensiones de la imagen.');
  }

  const safeZoom = Math.max(1, Math.min(2.5, Number.isFinite(zoom) ? zoom : 1));
  const minSide = Math.min(natW, natH);
  const cropSide = minSide / safeZoom;
  const maxShiftX = Math.max(0, (natW - cropSide) / 2);
  const maxShiftY = Math.max(0, (natH - cropSide) / 2);
  const shiftX = Math.max(-1, Math.min(1, offsetXRatio)) * maxShiftX;
  const shiftY = Math.max(-1, Math.min(1, offsetYRatio)) * maxShiftY;
  const sx = (natW - cropSide) / 2 + shiftX;
  const sy = (natH - cropSide) / 2 + shiftY;

  const sizes = [240, 192, 160, 128];
  const formats: Array<{ mime: string; quality: number }> = [
    { mime: 'image/webp', quality: 0.84 },
    { mime: 'image/webp', quality: 0.7 },
    { mime: 'image/jpeg', quality: 0.82 },
    { mime: 'image/jpeg', quality: 0.66 },
    { mime: 'image/jpeg', quality: 0.5 },
  ];

  let smallest = '';
  for (const size of sizes) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#18181e';
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, sx, sy, cropSide, cropSide, 0, 0, size, size);

    for (const fmt of formats) {
      const dataUrl = canvas.toDataURL(fmt.mime, fmt.quality);
      if (!dataUrl || dataUrl.startsWith('data:,')) continue;
      if (!smallest || dataUrl.length < smallest.length) {
        smallest = dataUrl;
      }
      if (dataUrl.length <= PROFILE_AVATAR_TARGET_LENGTH) {
        return sanitizeProfileAvatarUrl(dataUrl);
      }
    }
  }

  const safe = sanitizeProfileAvatarUrl(smallest);
  if (!safe) {
    throw new Error('La imagen es demasiado pesada. Intenta con otra foto.');
  }
  return safe;
}

export function loadImageFile(file: File): Promise<{ img: HTMLImageElement; objectUrl: string }> {
  if (!file.type.startsWith('image/')) {
    return Promise.reject(new Error('Selecciona una imagen válida de tu galería (PNG, JPG o WebP).'));
  }
  if (file.type === 'image/svg+xml') {
    return Promise.reject(new Error('Por seguridad, usa una imagen PNG, JPG o WebP.'));
  }
  if (file.size > MAX_AVATAR_FILE_BYTES) {
    return Promise.reject(new Error('La imagen supera los 12 MB permitidos.'));
  }
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, objectUrl });
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo cargar la imagen seleccionada.'));
    };
    img.src = objectUrl;
  });
}

export async function fetchPublicProfile(
  uid: string,
  forceRefresh = false
): Promise<PublicProfile | null> {
  if (!uid || !PROFILE_UID_PATTERN.test(uid)) return null;
  if (!forceRefresh && profileCache.has(uid)) {
    return profileCache.get(uid) ?? null;
  }
  const existing = profileInFlight.get(uid);
  if (existing && !forceRefresh) return existing;

  const task = (async (): Promise<PublicProfile | null> => {
    try {
      const snap = await getDoc(doc(db, PROFILES_COLLECTION, uid));
      if (!snap.exists()) {
        cacheProfile(uid, null);
        return null;
      }
      const parsed = docToPublicProfile(snap.id, snap.data() as Record<string, unknown>);
      cacheProfile(uid, parsed);
      return parsed;
    } catch {
      return profileCache.get(uid) ?? null;
    }
  })().finally(() => {
    profileInFlight.delete(uid);
  });

  profileInFlight.set(uid, task);
  return task;
}

export async function fetchPublicProfilesBatch(
  uids: string[],
  forceRefresh = false
): Promise<Record<string, PublicProfile>> {
  const unique = Array.from(new Set(uids.filter((u) => PROFILE_UID_PATTERN.test(u))));
  const results = await Promise.all(unique.map((u) => fetchPublicProfile(u, forceRefresh)));
  const map: Record<string, PublicProfile> = {};
  for (let i = 0; i < unique.length; i++) {
    const prof = results[i];
    if (prof) map[unique[i]] = prof;
  }
  return map;
}

export async function fetchProfileByUsername(raw: string): Promise<PublicProfile | null> {
  const checked = validateUsername(raw);
  if (!checked.valid) return null;
  try {
    const snap = await getDoc(doc(db, USERNAMES_COLLECTION, checked.normalized));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    if (typeof data.uid !== 'string' || !PROFILE_UID_PATTERN.test(data.uid)) return null;
    return fetchPublicProfile(data.uid, true);
  } catch {
    return null;
  }
}

export async function checkUsernameAvailability(
  raw: string,
  currentUid?: string | null
): Promise<UsernameCheckResult> {
  const checked = validateUsername(raw);
  if (!checked.valid) {
    return { valid: false, available: false, normalized: checked.normalized, reason: checked.reason };
  }
  try {
    const snap = await getDoc(doc(db, USERNAMES_COLLECTION, checked.normalized));
    if (!snap.exists()) {
      return { valid: true, available: true, normalized: checked.normalized };
    }
    const ownerUid = (snap.data() as Record<string, unknown>).uid;
    if (currentUid && ownerUid === currentUid) {
      return { valid: true, available: true, normalized: checked.normalized };
    }
    return {
      valid: true,
      available: false,
      normalized: checked.normalized,
      reason: 'Este @usuario ya está en uso.',
    };
  } catch {
    return {
      valid: true,
      available: false,
      normalized: checked.normalized,
      reason: 'No se pudo comprobar disponibilidad.',
    };
  }
}

export async function ensureUserPublicProfile(
  user: ProfileAuthUser
): Promise<PublicProfile | null> {
  if (!user.uid || !PROFILE_UID_PATTERN.test(user.uid)) return null;
  const existing = await fetchPublicProfile(user.uid, true);
  if (existing) return existing;
  if (user.emailVerified !== true) return null;

  const displayName = sanitizeDisplayName(user.displayName);
  const avatarUrl = sanitizeProfileAvatarUrl(user.photoURL);
  const candidates = buildDefaultUsernameCandidates(displayName, user.uid);

  for (const candidate of candidates) {
    try {
      const created = await runTransaction(db, async (tx) => {
        const profileRef = doc(db, PROFILES_COLLECTION, user.uid);
        const unameRef = doc(db, USERNAMES_COLLECTION, candidate);
        const [profileSnap, unameSnap] = await Promise.all([tx.get(profileRef), tx.get(unameRef)]);

        if (profileSnap.exists()) {
          return docToPublicProfile(profileSnap.id, profileSnap.data() as Record<string, unknown>);
        }
        if (unameSnap.exists()) {
          const owner = (unameSnap.data() as Record<string, unknown>).uid;
          if (owner !== user.uid) {
            return 'TAKEN' as const;
          }
        }

        tx.set(unameRef, {
          username: candidate,
          uid: user.uid,
          createdAt: serverTimestamp(),
        });
        tx.set(profileRef, {
          uid: user.uid,
          displayName,
          username: candidate,
          bio: '',
          avatarUrl,
          isPublic: true,
          followersCount: 0,
          followingCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        const now = Date.now();
        return {
          uid: user.uid,
          displayName,
          username: candidate,
          bio: '',
          avatarUrl,
          isPublic: true,
          followersCount: 0,
          followingCount: 0,
          createdAtMs: now,
          updatedAtMs: now,
        } satisfies PublicProfile;
      });

      if (created === 'TAKEN') continue;
      if (created) {
        cacheProfile(user.uid, created);
        return created;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (msg.includes('permission') || msg.includes('denied') || msg.includes('quota')) {
        handleFirestoreError(err, OperationType.CREATE, `${PROFILES_COLLECTION}/${user.uid}`);
      }
      continue;
    }
  }

  return null;
}

export async function saveUserPublicProfile(
  user: ProfileAuthUser,
  input: {
    displayName: string;
    username: string;
    bio: string;
    avatarUrl: string;
  }
): Promise<PublicProfile> {
  if (!user.uid || user.emailVerified !== true || !PROFILE_UID_PATTERN.test(user.uid)) {
    throw new Error('Debes iniciar sesión con una cuenta verificada para editar tu perfil.');
  }

  const displayName = sanitizeDisplayName(input.displayName, '');
  if (!displayName) {
    throw new Error('Escribe tu nombre visible.');
  }

  const checkedUsername = validateUsername(input.username);
  if (!checkedUsername.valid) {
    throw new Error(checkedUsername.reason || 'Nombre de usuario inválido.');
  }

  const bio = sanitizeBio(input.bio);
  const avatarUrl = sanitizeProfileAvatarUrl(input.avatarUrl);
  if (input.avatarUrl && !avatarUrl) {
    throw new Error('La imagen de perfil no es válida o excede el tamaño máximo permitido.');
  }

  try {
    const updated = await runTransaction(db, async (tx) => {
      const profileRef = doc(db, PROFILES_COLLECTION, user.uid);
      const newUnameRef = doc(db, USERNAMES_COLLECTION, checkedUsername.normalized);
      const [profileSnap, newUnameSnap] = await Promise.all([tx.get(profileRef), tx.get(newUnameRef)]);

      const prevData = profileSnap.exists()
        ? (profileSnap.data() as Record<string, unknown>)
        : null;
      const prevUsername =
        prevData && typeof prevData.username === 'string'
          ? normalizeUsernameInput(prevData.username)
          : '';
      const isRenaming = Boolean(prevUsername && prevUsername !== checkedUsername.normalized);

      let oldUnameSnap = null;
      const oldUnameRef = isRenaming ? doc(db, USERNAMES_COLLECTION, prevUsername) : null;
      if (oldUnameRef) {
        oldUnameSnap = await tx.get(oldUnameRef);
      }

      if (newUnameSnap.exists()) {
        const owner = (newUnameSnap.data() as Record<string, unknown>).uid;
        if (owner !== user.uid) {
          throw new Error('USERNAME_TAKEN');
        }
      } else {
        tx.set(newUnameRef, {
          username: checkedUsername.normalized,
          uid: user.uid,
          createdAt: serverTimestamp(),
        });
      }

      if (oldUnameRef && oldUnameSnap?.exists()) {
        const owner = (oldUnameSnap.data() as Record<string, unknown>).uid;
        if (owner === user.uid) {
          tx.delete(oldUnameRef);
        }
      }

      const now = Date.now();
      if (!prevData) {
        tx.set(profileRef, {
          uid: user.uid,
          displayName,
          username: checkedUsername.normalized,
          bio,
          avatarUrl,
          isPublic: true,
          followersCount: 0,
          followingCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return {
          uid: user.uid,
          displayName,
          username: checkedUsername.normalized,
          bio,
          avatarUrl,
          isPublic: true,
          followersCount: 0,
          followingCount: 0,
          createdAtMs: now,
          updatedAtMs: now,
        } satisfies PublicProfile;
      }

      tx.update(profileRef, {
        displayName,
        username: checkedUsername.normalized,
        bio,
        avatarUrl,
        updatedAt: serverTimestamp(),
      });

      return {
        uid: user.uid,
        displayName,
        username: checkedUsername.normalized,
        bio,
        avatarUrl,
        isPublic: true,
        followersCount:
          typeof prevData.followersCount === 'number' ? Math.max(0, Math.round(prevData.followersCount)) : 0,
        followingCount:
          typeof prevData.followingCount === 'number' ? Math.max(0, Math.round(prevData.followingCount)) : 0,
        createdAtMs: toMillis(prevData.createdAt),
        updatedAtMs: now,
      } satisfies PublicProfile;
    });

    cacheProfile(user.uid, updated);
    void syncFirebaseAuthDisplayName(updated.displayName, updated.avatarUrl);
    return updated;
  } catch (err) {
    if (err instanceof Error && err.message === 'USERNAME_TAKEN') {
      throw new Error('Ese @usuario ya está ocupado. Elige otro distinto.');
    }
    handleFirestoreError(err, OperationType.WRITE, `${PROFILES_COLLECTION}/${user.uid}`);
  }
}

export async function fetchFollowingIds(uid: string): Promise<Set<string>> {
  if (!uid || !PROFILE_UID_PATTERN.test(uid)) return new Set();
  const path = `${PROFILES_COLLECTION}/${uid}/${FOLLOWING_SUBCOLLECTION}`;
  try {
    const q = query(collection(db, path), where('followerUid', '==', uid), limit(FOLLOW_LIST_LIMIT));
    const snap = await getDocs(q);
    const ids = new Set<string>();
    snap.forEach((d) => {
      const target = (d.data() as Record<string, unknown>).targetUid;
      if (typeof target === 'string' && PROFILE_UID_PATTERN.test(target)) {
        ids.add(target);
      } else if (PROFILE_UID_PATTERN.test(d.id)) {
        ids.add(d.id);
      }
    });
    return ids;
  } catch {
    return new Set();
  }
}

export async function fetchFollowProfiles(
  uid: string,
  kind: 'followers' | 'following'
): Promise<PublicProfile[]> {
  if (!uid || !PROFILE_UID_PATTERN.test(uid)) return [];
  const sub = kind === 'followers' ? FOLLOWERS_SUBCOLLECTION : FOLLOWING_SUBCOLLECTION;
  const filterField = kind === 'followers' ? 'targetUid' : 'followerUid';
  const peerField = kind === 'followers' ? 'followerUid' : 'targetUid';
  const path = `${PROFILES_COLLECTION}/${uid}/${sub}`;

  try {
    const q = query(collection(db, path), where(filterField, '==', uid), limit(FOLLOW_LIST_LIMIT));
    const snap = await getDocs(q);
    const entries: Array<{ peerUid: string; createdAtMs: number }> = [];
    snap.forEach((d) => {
      const raw = d.data() as Record<string, unknown>;
      const peerUid = typeof raw[peerField] === 'string' ? (raw[peerField] as string) : d.id;
      if (PROFILE_UID_PATTERN.test(peerUid)) {
        entries.push({ peerUid, createdAtMs: toMillis(raw.createdAt) });
      }
    });
    entries.sort((a, b) => b.createdAtMs - a.createdAtMs);
    const profilesMap = await fetchPublicProfilesBatch(entries.map((e) => e.peerUid));
    return entries
      .map((e) => profilesMap[e.peerUid])
      .filter((p): p is PublicProfile => Boolean(p));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function toggleFollowUser(
  myUser: ProfileAuthUser,
  targetUid: string
): Promise<FollowToggleResult> {
  if (!myUser.uid || myUser.emailVerified !== true) {
    throw new Error('Inicia sesión con una cuenta verificada para seguir a otros creadores.');
  }
  if (!PROFILE_UID_PATTERN.test(myUser.uid) || !PROFILE_UID_PATTERN.test(targetUid)) {
    throw new Error('Usuario inválido.');
  }
  if (myUser.uid === targetUid) {
    throw new Error('No puedes seguirte a ti mismo.');
  }

  const lockKey = `${myUser.uid}:${targetUid}`;
  const inFlight = followLocks.get(lockKey);
  if (inFlight) return inFlight;

  const task = (async (): Promise<FollowToggleResult> => {
    const myEnsured = await ensureUserPublicProfile(myUser);
    if (!myEnsured) {
      throw new Error('No se pudo preparar tu perfil para seguir a otros usuarios.');
    }

    const myProfileRef = doc(db, PROFILES_COLLECTION, myUser.uid);
    const targetProfileRef = doc(db, PROFILES_COLLECTION, targetUid);
    const followerRef = doc(db, PROFILES_COLLECTION, targetUid, FOLLOWERS_SUBCOLLECTION, myUser.uid);
    const followingRef = doc(db, PROFILES_COLLECTION, myUser.uid, FOLLOWING_SUBCOLLECTION, targetUid);

    try {
      const result = await runTransaction(db, async (tx) => {
        const [mySnap, targetSnap, followerSnap, followingSnap] = await Promise.all([
          tx.get(myProfileRef),
          tx.get(targetProfileRef),
          tx.get(followerRef),
          tx.get(followingRef),
        ]);

        const myData = mySnap.exists() ? (mySnap.data() as Record<string, unknown>) : null;
        const myFollowing =
          myData && typeof myData.followingCount === 'number'
            ? Math.max(0, Math.round(myData.followingCount))
            : myEnsured.followingCount;

        if (!targetSnap.exists()) {
          return {
            following: false,
            targetFollowersCount: 0,
            myFollowingCount: myFollowing,
            targetProfileMissing: true,
          } satisfies FollowToggleResult;
        }

        const targetData = targetSnap.data() as Record<string, unknown>;
        const targetFollowers =
          typeof targetData.followersCount === 'number'
            ? Math.max(0, Math.round(targetData.followersCount))
            : 0;

        const currentlyFollowing = followerSnap.exists() && followingSnap.exists();

        if (!currentlyFollowing) {
          const nextTargetFollowers = targetFollowers + 1;
          const nextMyFollowing = myFollowing + 1;
          tx.set(followerRef, {
            followerUid: myUser.uid,
            targetUid,
            createdAt: serverTimestamp(),
          });
          tx.set(followingRef, {
            followerUid: myUser.uid,
            targetUid,
            createdAt: serverTimestamp(),
          });
          tx.update(targetProfileRef, {
            followersCount: nextTargetFollowers,
            updatedAt: serverTimestamp(),
          });
          tx.update(myProfileRef, {
            followingCount: nextMyFollowing,
            lastFollowTargetUid: targetUid,
            updatedAt: serverTimestamp(),
          });
          return {
            following: true,
            targetFollowersCount: nextTargetFollowers,
            myFollowingCount: nextMyFollowing,
          } satisfies FollowToggleResult;
        }

        const nextTargetFollowers = Math.max(0, targetFollowers - 1);
        const nextMyFollowing = Math.max(0, myFollowing - 1);
        tx.delete(followerRef);
        tx.delete(followingRef);
        tx.update(targetProfileRef, {
          followersCount: nextTargetFollowers,
          updatedAt: serverTimestamp(),
        });
        tx.update(myProfileRef, {
          followingCount: nextMyFollowing,
          lastFollowTargetUid: targetUid,
          updatedAt: serverTimestamp(),
        });
        return {
          following: false,
          targetFollowersCount: nextTargetFollowers,
          myFollowingCount: nextMyFollowing,
        } satisfies FollowToggleResult;
      });

      if (!result.targetProfileMissing) {
        const cachedTarget = profileCache.get(targetUid);
        if (cachedTarget) {
          cacheProfile(targetUid, { ...cachedTarget, followersCount: result.targetFollowersCount });
        }
        const cachedMe = profileCache.get(myUser.uid);
        if (cachedMe) {
          cacheProfile(myUser.uid, { ...cachedMe, followingCount: result.myFollowingCount });
        }
      }

      return result;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `${PROFILES_COLLECTION}/${targetUid}/followers/${myUser.uid}`);
    }
  })().finally(() => {
    followLocks.delete(lockKey);
  });

  followLocks.set(lockKey, task);
  return task;
}

export function resolveAuthorPresentation(
  fallback: { creatorUid: string; creatorName: string; creatorUsername?: string; creatorPhoto: string },
  profilesByUid: Record<string, PublicProfile>
): { displayName: string; handleLabel: string; username: string; avatarUrl: string } {
  const profile = profilesByUid[fallback.creatorUid];
  if (profile) {
    return {
      displayName: profile.displayName,
      handleLabel: `@${profile.username}`,
      username: profile.username,
      avatarUrl: profile.avatarUrl,
    };
  }
  const cleanName = sanitizeDisplayName(fallback.creatorName);
  const cleanUsername = fallback.creatorUsername ? normalizeUsernameInput(fallback.creatorUsername) : '';
  return {
    displayName: cleanName,
    handleLabel: cleanUsername ? `@${cleanUsername}` : `@${cleanName.toLowerCase().replace(/\s+/g, '')}`,
    username: cleanUsername,
    avatarUrl: sanitizeProfileAvatarUrl(fallback.creatorPhoto),
  };
}
