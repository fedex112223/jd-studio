import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebaseClient';
import { isCreatorUser, isPermissionDeniedError } from './themeTokens';
import {
  clampCardScale,
  clampNumber,
  clampPreviewOffset,
  CommunityInviteDraft,
  CommunityInviteRecord,
  DEFAULT_COMMUNITY_INVITE_DRAFT,
  normalizeHexColor,
  sanitizeHttpUrl,
  sanitizeIconSrc,
  validateInviteDraft,
} from './communityInvites';

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (val && typeof (val as any).toMillis === 'function') {
    return Number((val as any).toMillis()) || Date.now();
  }
  return Date.now();
}

function docToCommunityInviteRecord(id: string, d: Record<string, any>): CommunityInviteRecord | null {
  if (!d || typeof d.communityName !== 'string' || typeof d.description !== 'string') {
    return null;
  }
  const safeLink = sanitizeHttpUrl(String(d.linkUrl || ''));
  if (!safeLink) return null;

  return {
    id: String(d.id || id),
    communityName: d.communityName,
    description: d.description,
    linkUrl: safeLink,
    iconUrl: sanitizeIconSrc(String(d.iconUrl || '')),
    badgeText: typeof d.badgeText === 'string' ? d.badgeText : '',
    iconShape: ['rounded', 'circle', 'square'].includes(d.iconShape) ? d.iconShape : 'rounded',
    bgColor1: normalizeHexColor(d.bgColor1, DEFAULT_COMMUNITY_INVITE_DRAFT.bgColor1),
    bgColor2: normalizeHexColor(d.bgColor2, DEFAULT_COMMUNITY_INVITE_DRAFT.bgColor2),
    gradientAngle: Math.round(clampNumber(Number(d.gradientAngle), 0, 360, 135)),
    accentColor: normalizeHexColor(d.accentColor, DEFAULT_COMMUNITY_INVITE_DRAFT.accentColor),
    titleColor: normalizeHexColor(d.titleColor, DEFAULT_COMMUNITY_INVITE_DRAFT.titleColor),
    textColor: normalizeHexColor(d.textColor, DEFAULT_COMMUNITY_INVITE_DRAFT.textColor),
    buttonBlueTone: ['electric', 'royal', 'sky', 'neon', 'ocean'].includes(d.buttonBlueTone)
      ? d.buttonBlueTone
      : 'electric',
    visualEffect: [
      'none',
      'aurora',
      'neon-pulse',
      'sparkles',
      'holo-foil',
      'cyber-grid',
      'confetti-stars',
      'fire-embers',
    ].includes(d.visualEffect)
      ? d.visualEffect
      : 'aurora',
    effectIntensity: clampNumber(Number(d.effectIntensity), 0, 1, 0.78),
    borderStyle: ['solid', 'neon', 'double', 'glass'].includes(d.borderStyle)
      ? d.borderStyle
      : 'neon',
    borderRadius: Math.round(clampNumber(Number(d.borderRadius), 8, 40, 24)),
    glassBlur: Math.round(clampNumber(Number(d.glassBlur), 0, 32, 18)),
    shadowGlow: clampNumber(Number(d.shadowGlow), 0, 1, 0.65),
    cardScale: clampCardScale(Number(d.cardScale ?? 1)),
    previewOffsetX: clampPreviewOffset(Number(d.previewOffsetX ?? 0)),
    previewOffsetY: clampPreviewOffset(Number(d.previewOffsetY ?? 0)),
    showFloatingBanner: Boolean(d.showFloatingBanner),
    published: Boolean(d.published),
    ownerUid: String(d.ownerUid || ''),
    createdAtMs: toMillis(d.createdAt),
    updatedAtMs: toMillis(d.updatedAt),
  };
}

export function subscribePublishedCommunityInvites(
  onData: (invites: CommunityInviteRecord[]) => void,
  onError?: (message: string) => void
): () => void {
  const q = query(
    collection(db, 'community_invites'),
    where('published', '==', true),
    limit(20)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: CommunityInviteRecord[] = [];
      snapshot.forEach((docSnap) => {
        const parsed = docToCommunityInviteRecord(docSnap.id, docSnap.data());
        if (parsed && parsed.published) {
          list.push(parsed);
        }
      });
      list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'community_invites');
      } catch (wrapped) {
        onError?.(
          isPermissionDeniedError(error) || isPermissionDeniedError(wrapped)
            ? 'No se pudieron leer las tarjetas de invitación por reglas pendientes en Firestore.'
            : 'No se pudieron cargar las tarjetas de invitación del servidor.'
        );
      }
    }
  );
}

export function subscribeCreatorCommunityInvites(
  user: User | null | undefined,
  onData: (invites: CommunityInviteRecord[]) => void,
  onError?: (message: string, permissionDenied: boolean) => void
): () => void {
  if (!isCreatorUser(user) || !user) {
    onData([]);
    return () => {};
  }

  const q = query(collection(db, 'community_invites'), limit(30));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: CommunityInviteRecord[] = [];
      snapshot.forEach((docSnap) => {
        const parsed = docToCommunityInviteRecord(docSnap.id, docSnap.data());
        if (parsed) {
          list.push(parsed);
        }
      });
      list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'community_invites');
      } catch (wrapped) {
        const denied = isPermissionDeniedError(error) || isPermissionDeniedError(wrapped);
        onError?.(
          denied
            ? 'Permiso denegado al leer tarjetas de invitación. Verifica las reglas desplegadas en Firestore.'
            : 'No se pudieron cargar tus tarjetas de invitación.',
          denied
        );
      }
    }
  );
}

export async function saveCreatorCommunityInvite(
  user: User,
  draft: CommunityInviteDraft,
  existingInviteId?: string | null
): Promise<string> {
  if (!isCreatorUser(user)) {
    throw new Error('Solo la cuenta creadora verificada puede crear o editar tarjetas de invitación.');
  }

  const validated = validateInviteDraft(draft);
  if (validated.ok === false) {
    throw new Error(validated.message);
  }
  const clean = validated.clean;

  if (existingInviteId) {
    const inviteRef = doc(db, 'community_invites', existingInviteId);
    try {
      await updateDoc(inviteRef, {
        ...clean,
        updatedAt: serverTimestamp(),
      });
      return existingInviteId;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `community_invites/${existingInviteId}`);
    }
  }

  const inviteId = `inv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const inviteRef = doc(db, 'community_invites', inviteId);
  try {
    await setDoc(inviteRef, {
      id: inviteId,
      ...clean,
      ownerUid: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return inviteId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `community_invites/${inviteId}`);
  }
}

export async function toggleCommunityInvitePublished(
  user: User,
  invite: CommunityInviteRecord,
  published: boolean
): Promise<void> {
  if (!isCreatorUser(user)) {
    throw new Error('Solo la cuenta creadora verificada puede publicar tarjetas.');
  }
  const inviteRef = doc(db, 'community_invites', invite.id);
  try {
    await updateDoc(inviteRef, {
      published,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `community_invites/${invite.id}`);
  }
}

export async function deleteCreatorCommunityInvite(
  user: User,
  inviteId: string
): Promise<void> {
  if (!isCreatorUser(user)) {
    throw new Error('Solo la cuenta creadora verificada puede eliminar tarjetas.');
  }
  const inviteRef = doc(db, 'community_invites', inviteId);
  try {
    await deleteDoc(inviteRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `community_invites/${inviteId}`);
  }
}
