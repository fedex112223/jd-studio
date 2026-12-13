import { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebaseClient';
import {
  CREATOR_TOP_THEMES,
  CreatorTopThemeMeta,
  getCreatorThemeMeta,
  isUnlockableThemeId,
  UnlockableThemeId,
} from './uiGlassTheme';

export const CREATOR_EMAIL = 'jonascapo283@gmail.com';
export const UNLOCKED_THEMES_STORAGE_KEY = 'jdstudio_unlocked_themes_v1';
const UNLOCKED_THEMES_EVENT = 'jdstudio-unlocked-themes-change';

export interface ThemeTokenRecord {
  id: string;
  code: string;
  themeId: UnlockableThemeId;
  active: boolean;
  label: string;
  ownerUid: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ClaimThemeTokenResult {
  ok: boolean;
  code?: string;
  themeId?: UnlockableThemeId;
  themeMeta?: CreatorTopThemeMeta;
  message: string;
}

export function isCreatorUser(user: User | null | undefined): boolean {
  if (!user || !user.emailVerified || !user.email) return false;
  return user.email.trim().toLowerCase() === CREATOR_EMAIL;
}

export function normalizeTokenCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_')
    .replace(/[^A-Z0-9_-]/g, '');
}

export function isValidTokenCode(code: string): boolean {
  return /^[A-Z0-9_-]{3,40}$/.test(code);
}

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (val && typeof (val as any).toMillis === 'function') {
    return Number((val as any).toMillis()) || Date.now();
  }
  return Date.now();
}

export function loadLocalUnlockedThemes(): UnlockableThemeId[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(UNLOCKED_THEMES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(new Set(parsed.filter((item): item is UnlockableThemeId => isUnlockableThemeId(item))));
  } catch {
    return [];
  }
}

export function saveLocalUnlockedThemes(themeIds: UnlockableThemeId[]): UnlockableThemeId[] {
  const unique = Array.from(new Set(themeIds.filter((id): id is UnlockableThemeId => isUnlockableThemeId(id))));
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(UNLOCKED_THEMES_STORAGE_KEY, JSON.stringify(unique));
    } catch {
      // ignore storage quota failures
    }
    window.dispatchEvent(new CustomEvent<UnlockableThemeId[]>(UNLOCKED_THEMES_EVENT, { detail: unique }));
  }
  return unique;
}

export function addLocalUnlockedTheme(themeId: UnlockableThemeId): UnlockableThemeId[] {
  const current = loadLocalUnlockedThemes();
  if (current.includes(themeId)) return current;
  return saveLocalUnlockedThemes([...current, themeId]);
}

export function isPermissionDeniedError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return msg.toLowerCase().includes('permission-denied') || msg.toLowerCase().includes('missing or insufficient permissions');
}

export function subscribeCreatorThemeTokens(
  user: User,
  onData: (tokens: ThemeTokenRecord[]) => void,
  onError: (message: string, permissionDenied: boolean) => void
): () => void {
  if (!isCreatorUser(user)) {
    onData([]);
    return () => {};
  }

  const q = query(
    collection(db, 'theme_tokens'),
    orderBy('updatedAt', 'desc'),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: ThemeTokenRecord[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        if (!d || typeof d.code !== 'string' || !isUnlockableThemeId(d.themeId)) return;
        list.push({
          id: String(d.id || docSnap.id),
          code: d.code,
          themeId: d.themeId,
          active: Boolean(d.active),
          label: typeof d.label === 'string' ? d.label : '',
          ownerUid: String(d.ownerUid || ''),
          createdAtMs: toMillis(d.createdAt),
          updatedAtMs: toMillis(d.updatedAt),
        });
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'theme_tokens');
      } catch (wrapped) {
        const denied = isPermissionDeniedError(error) || isPermissionDeniedError(wrapped);
        onError(
          denied
            ? 'Las reglas de Firestore en tu proyecto aún no incluyen las colecciones de tokens. Publica el archivo firestore.rules actualizado en Firebase Console.'
            : 'No se pudieron cargar los tokens desde la nube.',
          denied
        );
      }
    }
  );
}

export async function createCreatorThemeToken(
  user: User,
  input: {
    code: string;
    themeId: UnlockableThemeId;
    active?: boolean;
    label?: string;
  }
): Promise<string> {
  if (!isCreatorUser(user)) {
    throw new Error('Solo la cuenta creadora verificada puede crear tokens.');
  }
  const code = normalizeTokenCode(input.code);
  if (!isValidTokenCode(code)) {
    throw new Error('El código del token debe tener entre 3 y 40 caracteres (A-Z, 0-9, _ o -).');
  }
  if (!isUnlockableThemeId(input.themeId)) {
    throw new Error('Selecciona uno de los temas desbloqueables válidos.');
  }

  const codeRef = doc(db, 'claimable_codes', code);
  try {
    const existingCode = await getDoc(codeRef);
    if (existingCode.exists()) {
      throw new Error(`El código "${code}" ya está en uso por otro token.`);
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('ya está en uso')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.GET, `claimable_codes/${code}`);
  }

  const tokenId = `tok_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const tokenRef = doc(db, 'theme_tokens', tokenId);
  const active = input.active !== false;
  const label = (input.label || '').trim().slice(0, 80);

  const batch = writeBatch(db);
  batch.set(tokenRef, {
    id: tokenId,
    code,
    themeId: input.themeId,
    active,
    label,
    ownerUid: user.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(codeRef, {
    code,
    tokenId,
    themeId: input.themeId,
    active,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return tokenId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `theme_tokens/${tokenId}`);
  }
}

export async function updateCreatorThemeToken(
  user: User,
  prevToken: ThemeTokenRecord,
  patch: {
    code?: string;
    themeId?: UnlockableThemeId;
    active?: boolean;
    label?: string;
  }
): Promise<void> {
  if (!isCreatorUser(user)) {
    throw new Error('Solo la cuenta creadora verificada puede editar tokens.');
  }

  const nextCode = normalizeTokenCode(patch.code ?? prevToken.code);
  if (!isValidTokenCode(nextCode)) {
    throw new Error('El código del token debe tener entre 3 y 40 caracteres (A-Z, 0-9, _ o -).');
  }

  const nextThemeId = patch.themeId ?? prevToken.themeId;
  if (!isUnlockableThemeId(nextThemeId)) {
    throw new Error('Tema seleccionado inválido.');
  }

  const nextActive = typeof patch.active === 'boolean' ? patch.active : prevToken.active;
  const nextLabel = (patch.label ?? prevToken.label).trim().slice(0, 80);
  const codeChanged = nextCode !== prevToken.code;

  if (codeChanged) {
    const newCodeRef = doc(db, 'claimable_codes', nextCode);
    try {
      const existingSnap = await getDoc(newCodeRef);
      if (existingSnap.exists() && existingSnap.data()?.tokenId !== prevToken.id) {
        throw new Error(`El código "${nextCode}" ya pertenece a otro token.`);
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes('ya pertenece a otro token')) {
        throw err;
      }
      handleFirestoreError(err, OperationType.GET, `claimable_codes/${nextCode}`);
    }
  }

  const batch = writeBatch(db);
  const tokenRef = doc(db, 'theme_tokens', prevToken.id);
  batch.update(tokenRef, {
    code: nextCode,
    themeId: nextThemeId,
    active: nextActive,
    label: nextLabel,
    updatedAt: serverTimestamp(),
  });

  if (codeChanged) {
    batch.delete(doc(db, 'claimable_codes', prevToken.code));
    batch.set(doc(db, 'claimable_codes', nextCode), {
      code: nextCode,
      tokenId: prevToken.id,
      themeId: nextThemeId,
      active: nextActive,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.update(doc(db, 'claimable_codes', nextCode), {
      themeId: nextThemeId,
      active: nextActive,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `theme_tokens/${prevToken.id}`);
  }
}

export async function deleteCreatorThemeToken(
  user: User,
  token: ThemeTokenRecord
): Promise<void> {
  if (!isCreatorUser(user)) {
    throw new Error('Solo la cuenta creadora verificada puede eliminar tokens.');
  }

  const batch = writeBatch(db);
  batch.delete(doc(db, 'theme_tokens', token.id));
  batch.delete(doc(db, 'claimable_codes', token.code));

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `theme_tokens/${token.id}`);
  }
}

export async function claimThemeToken(
  rawCode: string,
  user: User | null
): Promise<ClaimThemeTokenResult> {
  const code = normalizeTokenCode(rawCode);
  if (!isValidTokenCode(code)) {
    return {
      ok: false,
      message: 'Ingresa un código de token válido (mínimo 3 caracteres, letras/números/-/_).',
    };
  }

  const codeRef = doc(db, 'claimable_codes', code);
  let codeData: Record<string, any> | null = null;
  try {
    const snap = await getDoc(codeRef);
    if (!snap.exists()) {
      return {
        ok: false,
        message: `El token "${code}" no existe. Revisa el código con el creador.`,
      };
    }
    codeData = snap.data() || null;
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      return {
        ok: false,
        message: 'El sistema de reclamo en la nube requiere publicar las reglas actualizadas de Firestore.',
      };
    }
    try {
      handleFirestoreError(err, OperationType.GET, `claimable_codes/${code}`);
    } catch {
      return {
        ok: false,
        message: 'No se pudo verificar el token ahora mismo. Revisa tu conexión e inténtalo de nuevo.',
      };
    }
  }

  if (!codeData || !isUnlockableThemeId(codeData.themeId)) {
    return {
      ok: false,
      message: 'El token no contiene un tema válido.',
    };
  }

  if (codeData.active !== true) {
    return {
      ok: false,
      message: `El token "${code}" fue dado de baja y no se puede reclamar en este momento.`,
    };
  }

  const themeId = codeData.themeId;
  const themeMeta = getCreatorThemeMeta(themeId) || CREATOR_TOP_THEMES[0];
  addLocalUnlockedTheme(themeId);

  if (user && user.emailVerified) {
    try {
      await setDoc(doc(db, 'users', user.uid, 'unlocked_themes', themeId), {
        themeId,
        claimedCode: code,
        unlockedAt: serverTimestamp(),
      });
    } catch (err) {
      // Log via handleFirestoreError pattern cleanly, while still keeping local unlock active
      try {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/unlocked_themes/${themeId}`);
      } catch {
        // non-fatal: local device already unlocked
      }
    }
  }

  return {
    ok: true,
    code,
    themeId,
    themeMeta,
    message: `¡Token "${code}" reclamado! Desbloqueaste el tema "${themeMeta.label}".`,
  };
}

export async function syncUserUnlockedThemesFromCloud(user: User): Promise<UnlockableThemeId[]> {
  if (!user.emailVerified) {
    return loadLocalUnlockedThemes();
  }
  try {
    const snap = await getDocs(
      query(collection(db, 'users', user.uid, 'unlocked_themes'), limit(100))
    );
    const cloudIds: UnlockableThemeId[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      if (isUnlockableThemeId(data?.themeId)) {
        cloudIds.push(data.themeId);
      } else if (isUnlockableThemeId(docSnap.id)) {
        cloudIds.push(docSnap.id);
      }
    });
    const merged = Array.from(new Set([...loadLocalUnlockedThemes(), ...cloudIds]));
    return saveLocalUnlockedThemes(merged);
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.LIST, `users/${user.uid}/unlocked_themes`);
    } catch {
      // Fallback to local unlocked cache
    }
    return loadLocalUnlockedThemes();
  }
}

export function useUnlockedThemes(firebaseUser: User | null) {
  const [unlockedIds, setUnlockedIds] = useState<UnlockableThemeId[]>(loadLocalUnlockedThemes);
  const creatorMode = isCreatorUser(firebaseUser);

  useEffect(() => {
    const onCustom = (ev: Event) => {
      const next = (ev as CustomEvent<UnlockableThemeId[]>).detail;
      if (Array.isArray(next)) {
        setUnlockedIds(next);
      }
    };
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === UNLOCKED_THEMES_STORAGE_KEY) {
        setUnlockedIds(loadLocalUnlockedThemes());
      }
    };
    window.addEventListener(UNLOCKED_THEMES_EVENT, onCustom);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(UNLOCKED_THEMES_EVENT, onCustom);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!firebaseUser || !firebaseUser.emailVerified) return;
    syncUserUnlockedThemesFromCloud(firebaseUser).then((merged) => {
      if (active) setUnlockedIds(merged);
    });
    return () => {
      active = false;
    };
  }, [firebaseUser?.uid, firebaseUser?.emailVerified]);

  const isThemeUnlocked = useCallback(
    (id: UnlockableThemeId) => creatorMode || unlockedIds.includes(id),
    [creatorMode, unlockedIds]
  );

  return {
    unlockedIds,
    creatorMode,
    isThemeUnlocked,
  };
}
