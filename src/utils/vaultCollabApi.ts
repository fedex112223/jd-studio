import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AnimatedColorConfig,
  ArtSubLayer,
  BrushStyle,
  CanvasElement,
  Frame,
  Point,
  Project,
  UnlockedPrivateSession,
} from '../types/animation';
import { StrokeGradientMode } from './smartColorEngine';
import { db } from './firebaseClient';
import {
  decryptStringWithDek,
  deriveLegacyDekBase64,
  encryptStringWithDek,
  sha256Base64,
} from './privateVaultCrypto';
import {
  PROFILE_DISPLAY_NAME_MAX_LENGTH,
  PROFILE_UID_PATTERN,
  fetchPublicProfile,
  getCachedPublicProfile,
  normalizeUsernameInput,
  sanitizeDisplayName,
  validateUsername,
} from './userProfileApi';

// Constants synchronized verbatim with firebase-blueprint.json & firestore.rules
const VAULTS_COLLECTION = 'private_vaults';
const PRESENCE_SUBCOLLECTION = 'presence';
const LIVE_OPS_SUBCOLLECTION = 'live_ops';
const PRESENCE_LIMIT = 20;
const LIVE_OPS_LIMIT = 120;
const PRESENCE_HEARTBEAT_MS = 20000;
const PRESENCE_STALE_MS = 52000;
const PRESENCE_STROKE_CIPHERTEXT_MAX = 60000;
const LIVE_OP_CIPHERTEXT_MAX = 550000;
const LIVE_OP_GZIP_THRESHOLD = 48000;
const LIVE_OPS_PRUNE_THRESHOLD = 48;
const LIVE_OPS_KEEP_RECENT = 20;
const MAX_LIVE_STROKE_POINTS = 100;
const MAX_SEEN_OP_IDS = 600;
const VALID_ID_PATTERN = /^[a-zA-Z0-9_-]{4,64}$/;

const PEER_ACCENT_PALETTE = [
  '#93c5fd',
  '#f0489e',
  '#34d399',
  '#fbbf24',
  '#a78bfa',
  '#38bdf8',
  '#fb7185',
  '#2dd4bf',
];

export interface LiveStrokeData {
  points: Point[];
  pointWidths?: number[];
  color: string;
  secondaryColor?: string;
  width: number;
  opacity: number;
  brushStyle: BrushStyle;
  taperStart: number;
  taperEnd: number;
  isEraser: boolean;
  layerId: string;
  subLayer?: ArtSubLayer | 'all';
  gradientStops?: string[];
  gradientMode?: StrokeGradientMode;
  gradientAngle?: number;
  animatedColor?: AnimatedColorConfig | null;
}

export interface LiveStrokePayload {
  frameIndex: number;
  stroke: LiveStrokeData;
  cursor: Point | null;
}

export interface RemotePeerState {
  sessionId: string;
  uid: string;
  displayName: string;
  username: string;
  avatarUrl: string;
  accentColor: string;
  frameIndex: number;
  isDrawing: boolean;
  liveStroke: LiveStrokePayload | null;
  lastSeenAtMs: number;
  joinedAtMs: number;
}

export interface CollabIdentity {
  uid: string;
  displayName: string;
  username: string;
  avatarUrl: string;
  profileVersion: number;
}

export interface VaultLiveKey {
  dekBase64: string;
  roomMac: string;
}

export interface ElementsDeltaPayload {
  frameId: string;
  frameIndex: number;
  added: CanvasElement[];
  updated: CanvasElement[];
  removedIds: string[];
  updatedAt: number;
}

export type DecodedLiveOp =
  | { id: string; sessionId: string; uid: string; kind: 'delta'; payload: ElementsDeltaPayload; createdAtMs: number }
  | { id: string; sessionId: string; uid: string; kind: 'snapshot'; project: Project; createdAtMs: number }
  | { id: string; sessionId: string; uid: string; kind: 'reload'; createdAtMs: number };

function randomToken(len: number): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const bytes = new Uint8Array(len);
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < len; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = '';
  for (let i = 0; i < len; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

export function createCollabSessionId(uid: string): string {
  const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 14) || 'user';
  return `s_${safeUid}_${randomToken(12)}`;
}

function createOpId(): string {
  return `op_${Date.now().toString(36)}_${randomToken(10)}`;
}

export function pickAccentColorForUid(uid: string): string {
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = (hash * 31 + uid.charCodeAt(i)) >>> 0;
  }
  return PEER_ACCENT_PALETTE[hash % PEER_ACCENT_PALETTE.length];
}

function toMillis(val: unknown): number | null {
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof (val as { toMillis?: unknown }).toMillis === 'function') {
    const ms = Number((val as { toMillis: () => number }).toMillis());
    return Number.isFinite(ms) ? ms : null;
  }
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  return null;
}

function extractHttpsAvatar(url: string): string {
  const trimmed = (url || '').trim();
  if (trimmed.startsWith('https://') && trimmed.length <= 500) {
    return trimmed;
  }
  return '';
}

function safeUsernameForRule(raw: string): string {
  const norm = normalizeUsernameInput(raw || '');
  if (!norm) return '';
  const checked = validateUsername(norm);
  return checked.valid ? checked.normalized : '';
}

function clampFrameIndex(idx: number): number {
  if (!Number.isFinite(idx) || idx < 0) return 0;
  return Math.min(5000, Math.floor(idx));
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function sampleLiveStrokeForBroadcast(
  stroke: LiveStrokeData,
  frameIndex: number
): LiveStrokePayload | null {
  if (!stroke || !Array.isArray(stroke.points) || stroke.points.length === 0) return null;
  const total = stroke.points.length;
  const rawLast = stroke.points[total - 1];
  const cursor: Point | null =
    rawLast && Number.isFinite(rawLast.x) && Number.isFinite(rawLast.y)
      ? { x: round1(rawLast.x), y: round1(rawLast.y) }
      : null;

  let sampledPoints: Point[];
  let sampledWidths: number[] | undefined;

  if (total <= MAX_LIVE_STROKE_POINTS) {
    sampledPoints = stroke.points.map((p) => ({
      x: round1(p.x),
      y: round1(p.y),
    }));
    if (Array.isArray(stroke.pointWidths) && stroke.pointWidths.length === total) {
      sampledWidths = stroke.pointWidths.map((w) => round1(w));
    }
  } else {
    sampledPoints = [];
    const hasWidths = Array.isArray(stroke.pointWidths) && stroke.pointWidths.length === total;
    if (hasWidths) sampledWidths = [];
    const step = (total - 1) / (MAX_LIVE_STROKE_POINTS - 1);
    for (let i = 0; i < MAX_LIVE_STROKE_POINTS; i++) {
      const idx = i === MAX_LIVE_STROKE_POINTS - 1 ? total - 1 : Math.round(i * step);
      const p = stroke.points[idx];
      sampledPoints.push({
        x: round1(p.x),
        y: round1(p.y),
      });
      if (hasWidths && sampledWidths && stroke.pointWidths) {
        sampledWidths.push(round1(stroke.pointWidths[idx]));
      }
    }
  }

  return {
    frameIndex: clampFrameIndex(frameIndex),
    cursor,
    stroke: {
      points: sampledPoints,
      ...(sampledWidths ? { pointWidths: sampledWidths } : {}),
      color: stroke.color,
      ...(stroke.secondaryColor ? { secondaryColor: stroke.secondaryColor } : {}),
      width: round1(stroke.width),
      opacity: Math.round(stroke.opacity * 100) / 100,
      brushStyle: stroke.brushStyle,
      taperStart: stroke.taperStart,
      taperEnd: stroke.taperEnd,
      isEraser: Boolean(stroke.isEraser),
      layerId: stroke.layerId,
      ...(stroke.subLayer ? { subLayer: stroke.subLayer } : {}),
      ...(stroke.gradientStops ? { gradientStops: stroke.gradientStops } : {}),
      ...(stroke.gradientMode ? { gradientMode: stroke.gradientMode } : {}),
      ...(typeof stroke.gradientAngle === 'number' ? { gradientAngle: stroke.gradientAngle } : {}),
    },
  };
}

export async function resolveVaultLiveKey(
  session: UnlockedPrivateSession
): Promise<VaultLiveKey | null> {
  if (!session.vaultId || !VALID_ID_PATTERN.test(session.vaultId)) return null;
  let dekBase64 = session.dekBase64 || '';
  if (!dekBase64 && session.password && session.saltBase64) {
    try {
      dekBase64 = await deriveLegacyDekBase64(
        session.password,
        session.saltBase64,
        session.iterations || 150000
      );
    } catch {
      return null;
    }
  }
  if (!dekBase64) return null;
  const roomMac = await sha256Base64(`jd-live-room:${session.vaultId}:${dekBase64}`);
  return { dekBase64, roomMac };
}

export async function checkVaultCloudBaseline(
  vaultId: string
): Promise<{ existsInCloud: boolean; ownerUid: string | null; serverUpdatedAtMs: number }> {
  if (!vaultId || !VALID_ID_PATTERN.test(vaultId)) {
    return { existsInCloud: false, ownerUid: null, serverUpdatedAtMs: Date.now() };
  }
  try {
    const snap = await getDoc(doc(db, VAULTS_COLLECTION, vaultId));
    if (!snap.exists()) {
      return { existsInCloud: false, ownerUid: null, serverUpdatedAtMs: Date.now() };
    }
    const data = snap.data() as Record<string, unknown>;
    const updatedAtMs = toMillis(data.updatedAt) ?? toMillis(data.createdAt) ?? Date.now();
    return {
      existsInCloud: true,
      ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : null,
      serverUpdatedAtMs: updatedAtMs,
    };
  } catch {
    return { existsInCloud: false, ownerUid: null, serverUpdatedAtMs: Date.now() };
  }
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToUint8(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function encodePayloadText(jsonText: string): Promise<{ text: string; encoding: 'json' | 'gzip' }> {
  if (
    jsonText.length >= LIVE_OP_GZIP_THRESHOLD &&
    typeof CompressionStream !== 'undefined'
  ) {
    try {
      const stream = new CompressionStream('gzip');
      const writer = stream.writable.getWriter();
      await writer.write(new TextEncoder().encode(jsonText));
      await writer.close();
      const compressedBuf = await new Response(stream.readable).arrayBuffer();
      const b64 = uint8ToBase64(new Uint8Array(compressedBuf));
      if (b64.length < jsonText.length) {
        return { text: b64, encoding: 'gzip' };
      }
    } catch {
      // fallback to plain json
    }
  }
  return { text: jsonText, encoding: 'json' };
}

async function decodePayloadText(text: string, encoding: 'json' | 'gzip'): Promise<string> {
  if (encoding === 'gzip') {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('DecompressionStream no disponible');
    }
    const bytes = base64ToUint8(text);
    const stream = new DecompressionStream('gzip');
    const writer = stream.writable.getWriter();
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    await writer.write(copy);
    await writer.close();
    return new Response(stream.readable).text();
  }
  return text;
}

function structuralFieldsEqual(prev: Project, next: Project): boolean {
  if (prev.layers.length !== next.layers.length || prev.frames.length !== next.frames.length) {
    return false;
  }
  const pKeys = Object.keys(prev) as (keyof Project)[];
  const nKeys = Object.keys(next) as (keyof Project)[];
  if (pKeys.length !== nKeys.length) return false;
  for (const k of pKeys) {
    if (k === 'frames' || k === 'updatedAt') continue;
    if (k === 'layers') {
      if (prev.layers !== next.layers && JSON.stringify(prev.layers) !== JSON.stringify(next.layers)) {
        return false;
      }
      continue;
    }
    if (prev[k] !== next[k]) return false;
  }
  return true;
}

function sameFrameMeta(pf: Frame, nf: Frame): boolean {
  if (pf.id !== nf.id) return false;
  const pKeys = Object.keys(pf) as (keyof Frame)[];
  const nKeys = Object.keys(nf) as (keyof Frame)[];
  if (pKeys.length !== nKeys.length) return false;
  for (const k of pKeys) {
    if (k === 'elements') continue;
    if (pf[k] !== nf[k]) return false;
  }
  return true;
}

export function computeProjectLiveChange(
  prev: Project,
  next: Project
): { kind: 'delta'; payload: ElementsDeltaPayload } | { kind: 'snapshot'; project: Project } | null {
  if (prev === next) return null;

  if (structuralFieldsEqual(prev, next)) {
    let changedFrameIdx = -1;
    let multipleFramesChanged = false;
    for (let i = 0; i < prev.frames.length; i++) {
      const pf = prev.frames[i];
      const nf = next.frames[i];
      if (!sameFrameMeta(pf, nf)) {
        multipleFramesChanged = true;
        break;
      }
      if (pf.elements !== nf.elements) {
        if (changedFrameIdx !== -1) {
          multipleFramesChanged = true;
          break;
        }
        changedFrameIdx = i;
      }
    }

    if (!multipleFramesChanged) {
      if (changedFrameIdx === -1) return null;
      const pf = prev.frames[changedFrameIdx];
      const nf = next.frames[changedFrameIdx];
      const prevMap = new Map<string, CanvasElement>();
      for (const el of pf.elements) prevMap.set(el.id, el);
      const nextIds = new Set<string>();
      const added: CanvasElement[] = [];
      const updated: CanvasElement[] = [];
      for (const el of nf.elements) {
        nextIds.add(el.id);
        const oldEl = prevMap.get(el.id);
        if (!oldEl) {
          added.push(el);
        } else if (oldEl !== el && JSON.stringify(oldEl) !== JSON.stringify(el)) {
          updated.push(el);
        }
      }
      const removedIds: string[] = [];
      for (const el of pf.elements) {
        if (!nextIds.has(el.id)) removedIds.push(el.id);
      }
      if (added.length === 0 && updated.length === 0 && removedIds.length === 0) {
        // Possibly element reorder within the same frame
        if (
          pf.elements.length === nf.elements.length &&
          pf.elements.every((el, i) => el.id === nf.elements[i].id)
        ) {
          return null;
        }
        return { kind: 'snapshot', project: next };
      }
      return {
        kind: 'delta',
        payload: {
          frameId: nf.id,
          frameIndex: changedFrameIdx,
          added,
          updated,
          removedIds,
          updatedAt: next.updatedAt || Date.now(),
        },
      };
    }
  }

  return { kind: 'snapshot', project: next };
}

export function applyProjectLiveDelta(
  current: Project,
  delta: ElementsDeltaPayload
): Project {
  let targetIdx = current.frames.findIndex((f) => f.id === delta.frameId);
  if (targetIdx === -1 && delta.frameIndex >= 0 && delta.frameIndex < current.frames.length) {
    targetIdx = delta.frameIndex;
  }
  if (targetIdx === -1) return current;

  const targetFrame = current.frames[targetIdx];
  const removedSet = new Set(delta.removedIds);
  const updatedMap = new Map<string, CanvasElement>();
  for (const el of delta.updated) updatedMap.set(el.id, el);

  const nextElements: CanvasElement[] = [];
  const existingIds = new Set<string>();
  let mutated = false;

  for (const el of targetFrame.elements) {
    if (removedSet.has(el.id)) {
      mutated = true;
      continue;
    }
    const replacement = updatedMap.get(el.id);
    if (replacement) {
      nextElements.push(replacement);
      existingIds.add(replacement.id);
      mutated = true;
    } else {
      nextElements.push(el);
      existingIds.add(el.id);
    }
  }

  for (const el of delta.added) {
    if (!existingIds.has(el.id)) {
      nextElements.push(el);
      existingIds.add(el.id);
      mutated = true;
    }
  }

  if (!mutated) return current;

  const nextFrame: Frame = {
    ...targetFrame,
    elements: nextElements,
  };
  const nextFrames = current.frames.slice();
  nextFrames[targetIdx] = nextFrame;

  return {
    ...current,
    updatedAt: Math.max(current.updatedAt || 0, delta.updatedAt || Date.now()),
    frames: nextFrames,
  };
}

export interface VaultPresenceController {
  updateIdentity: (identity: CollabIdentity) => void;
  updateFrameIndex: (frameIndex: number) => void;
  publishLiveStroke: (payload: LiveStrokePayload | null) => void;
  leave: () => Promise<void>;
}

export function startVaultPresenceSession(params: {
  vaultId: string;
  sessionId: string;
  liveKey: VaultLiveKey;
  initialIdentity: CollabIdentity;
  initialFrameIndex?: number;
  onError?: (err: unknown) => void;
}): VaultPresenceController {
  const { vaultId, sessionId, liveKey, onError } = params;
  const presenceRef = doc(db, VAULTS_COLLECTION, vaultId, PRESENCE_SUBCOLLECTION, sessionId);
  const accentColor = pickAccentColorForUid(params.initialIdentity.uid);

  let identity = { ...params.initialIdentity };
  let frameIndex = clampFrameIndex(params.initialFrameIndex ?? 0);
  let activeStrokeIv = '';
  let activeStrokeCiphertext = '';
  let isDrawing = false;
  let joined = false;
  let left = false;
  let writeChain = Promise.resolve();
  let heartbeatTimer: number | null = null;
  let strokeSeq = 0;

  const buildFullDoc = (active: boolean) => ({
    sessionId,
    vaultId,
    uid: identity.uid,
    roomMac: liveKey.roomMac,
    displayName: sanitizeDisplayName(identity.displayName).slice(0, PROFILE_DISPLAY_NAME_MAX_LENGTH),
    username: safeUsernameForRule(identity.username),
    avatarHttpsUrl: extractHttpsAvatar(identity.avatarUrl),
    profileVersion: Math.max(0, Math.min(9999999999999, Math.floor(identity.profileVersion || 0))),
    accentColor,
    frameIndex,
    isDrawing,
    strokeIv: activeStrokeIv,
    strokeCiphertext: activeStrokeCiphertext,
    active,
    joinedAt: serverTimestamp(),
    lastSeenAt: serverTimestamp(),
  });

  const enqueue = (fn: () => Promise<void>) => {
    writeChain = writeChain
      .then(async () => {
        if (left) return;
        await fn();
      })
      .catch((err) => {
        onError?.(err);
      });
  };

  const writePatch = async (patch: Record<string, unknown>) => {
    if (left) return;
    if (!joined) {
      await setDoc(presenceRef, buildFullDoc(true));
      joined = true;
      return;
    }
    try {
      await updateDoc(presenceRef, {
        ...patch,
        lastSeenAt: serverTimestamp(),
      });
    } catch {
      if (left) return;
      await setDoc(presenceRef, buildFullDoc(true));
      joined = true;
    }
  };

  // Initial join
  enqueue(async () => {
    await setDoc(presenceRef, buildFullDoc(true));
    joined = true;
  });

  // Visibility-aware heartbeat (every 20s while visible)
  const triggerHeartbeat = () => {
    if (left) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    enqueue(() => writePatch({ active: true }));
  };

  heartbeatTimer = window.setInterval(triggerHeartbeat, PRESENCE_HEARTBEAT_MS);

  const handleVisibility = () => {
    if (left) return;
    if (document.visibilityState === 'visible') {
      enqueue(() => writePatch({ active: true }));
    }
  };

  const handlePageHide = () => {
    if (left) return;
    void deleteDoc(presenceRef).catch(() => {});
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibility);
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handlePageHide);
  }

  return {
    updateIdentity(next: CollabIdentity) {
      if (left) return;
      const changed =
        next.displayName !== identity.displayName ||
        next.username !== identity.username ||
        next.avatarUrl !== identity.avatarUrl ||
        next.profileVersion !== identity.profileVersion;
      identity = { ...next };
      if (!changed) return;
      enqueue(() =>
        writePatch({
          displayName: sanitizeDisplayName(identity.displayName).slice(
            0,
            PROFILE_DISPLAY_NAME_MAX_LENGTH
          ),
          username: safeUsernameForRule(identity.username),
          avatarHttpsUrl: extractHttpsAvatar(identity.avatarUrl),
          profileVersion: Math.max(
            0,
            Math.min(9999999999999, Math.floor(identity.profileVersion || 0))
          ),
        })
      );
    },

    updateFrameIndex(nextFrame: number) {
      if (left) return;
      const clamped = clampFrameIndex(nextFrame);
      if (clamped === frameIndex) return;
      frameIndex = clamped;
      enqueue(() => writePatch({ frameIndex }));
    },

    publishLiveStroke(payload: LiveStrokePayload | null) {
      if (left) return;
      const mySeq = ++strokeSeq;
      if (!payload) {
        if (!isDrawing && !activeStrokeCiphertext) return;
        isDrawing = false;
        activeStrokeIv = '';
        activeStrokeCiphertext = '';
        enqueue(async () => {
          if (mySeq !== strokeSeq) return;
          await writePatch({
            isDrawing: false,
            strokeIv: '',
            strokeCiphertext: '',
          });
        });
        return;
      }

      enqueue(async () => {
        if (mySeq !== strokeSeq || left) return;
        const json = JSON.stringify(payload);
        if (json.length > 42000) return;
        const encrypted = await encryptStringWithDek(json, liveKey.dekBase64);
        if (mySeq !== strokeSeq || left) return;
        if (encrypted.ciphertextBase64.length > PRESENCE_STROKE_CIPHERTEXT_MAX) return;
        isDrawing = true;
        activeStrokeIv = encrypted.ivBase64;
        activeStrokeCiphertext = encrypted.ciphertextBase64;
        frameIndex = clampFrameIndex(payload.frameIndex);
        await writePatch({
          frameIndex,
          isDrawing: true,
          strokeIv: activeStrokeIv,
          strokeCiphertext: activeStrokeCiphertext,
        });
      });
    },

    async leave() {
      if (left) return;
      left = true;
      if (heartbeatTimer !== null) {
        window.clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('pagehide', handlePageHide);
        window.removeEventListener('beforeunload', handlePageHide);
      }
      try {
        await deleteDoc(presenceRef);
      } catch {
        try {
          await updateDoc(presenceRef, {
            active: false,
            isDrawing: false,
            strokeIv: '',
            strokeCiphertext: '',
            lastSeenAt: serverTimestamp(),
          });
        } catch {
          // ignore on disconnect/offline
        }
      }
    },
  };
}

interface RawPresenceDoc {
  sessionId: string;
  uid: string;
  displayName: string;
  username: string;
  avatarHttpsUrl: string;
  profileVersion: number;
  accentColor: string;
  frameIndex: number;
  isDrawing: boolean;
  strokeIv: string;
  strokeCiphertext: string;
  active: boolean;
  lastSeenAtMs: number;
  joinedAtMs: number;
}

export function subscribeVaultPresence(params: {
  vaultId: string;
  mySessionId: string;
  liveKey: VaultLiveKey;
  onPeersChange: (peers: RemotePeerState[]) => void;
  onError?: (err: unknown) => void;
}): () => void {
  const { vaultId, mySessionId, liveKey, onPeersChange, onError } = params;
  const q = query(
    collection(db, VAULTS_COLLECTION, vaultId, PRESENCE_SUBCOLLECTION),
    where('vaultId', '==', vaultId),
    limit(PRESENCE_LIMIT)
  );

  let disposed = false;
  let serverClockOffsetMs = 0;
  let latestRawDocs: RawPresenceDoc[] = [];
  const strokeCache = new Map<string, LiveStrokePayload | null>();
  const fetchedProfileVersionByUid = new Map<string, number>();

  const emitPeers = () => {
    if (disposed) return;
    const approxServerNow = Date.now() - serverClockOffsetMs;
    const activePeers: RemotePeerState[] = [];

    for (const raw of latestRawDocs) {
      if (!raw.active) continue;
      if (approxServerNow - raw.lastSeenAtMs > PRESENCE_STALE_MS) continue;
      const cachedProfile = getCachedPublicProfile(raw.uid);
      const avatarUrl =
        cachedProfile?.avatarUrl || raw.avatarHttpsUrl || '';
      const liveStroke =
        raw.isDrawing && raw.strokeIv && raw.strokeCiphertext
          ? strokeCache.get(`${raw.sessionId}:${raw.strokeIv}`) ?? null
          : null;

      activePeers.push({
        sessionId: raw.sessionId,
        uid: raw.uid,
        displayName: cachedProfile?.displayName || raw.displayName,
        username: cachedProfile?.username || raw.username,
        avatarUrl,
        accentColor: raw.accentColor,
        frameIndex: raw.frameIndex,
        isDrawing: raw.isDrawing && Boolean(liveStroke),
        liveStroke,
        lastSeenAtMs: raw.lastSeenAtMs,
        joinedAtMs: raw.joinedAtMs,
      });
    }

    activePeers.sort((a, b) => a.joinedAtMs - b.joinedAtMs || a.sessionId.localeCompare(b.sessionId));
    onPeersChange(activePeers);
  };

  const unsub = onSnapshot(
    q,
    (snapshot) => {
      if (disposed) return;
      const nextRaw: RawPresenceDoc[] = [];
      const decryptTasks: Array<{ cacheKey: string; iv: string; ct: string }> = [];
      const profileFetchTasks: Array<{ uid: string; version: number; force: boolean }> = [];

      snapshot.forEach((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        const sid = typeof d.sessionId === 'string' ? d.sessionId : docSnap.id;
        const lastSeen = toMillis(d.lastSeenAt);

        if (sid === mySessionId) {
          if (lastSeen !== null && !docSnap.metadata.hasPendingWrites) {
            serverClockOffsetMs = Date.now() - lastSeen;
          }
          return;
        }

        if (d.roomMac !== liveKey.roomMac) return;
        const peerUid = typeof d.uid === 'string' ? d.uid : '';
        if (!PROFILE_UID_PATTERN.test(peerUid)) return;

        const strokeIv = typeof d.strokeIv === 'string' ? d.strokeIv : '';
        const strokeCiphertext = typeof d.strokeCiphertext === 'string' ? d.strokeCiphertext : '';
        const isDrawing = d.isDrawing === true;
        const profileVersion =
          typeof d.profileVersion === 'number' && Number.isFinite(d.profileVersion)
            ? Math.max(0, Math.floor(d.profileVersion))
            : 0;
        const nowApprox = Date.now() - serverClockOffsetMs;
        const raw: RawPresenceDoc = {
          sessionId: sid,
          uid: peerUid,
          displayName: sanitizeDisplayName(d.displayName, 'Colaborador'),
          username: typeof d.username === 'string' ? normalizeUsernameInput(d.username) : '',
          avatarHttpsUrl: typeof d.avatarHttpsUrl === 'string' ? extractHttpsAvatar(d.avatarHttpsUrl) : '',
          profileVersion,
          accentColor:
            typeof d.accentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(d.accentColor)
              ? d.accentColor
              : pickAccentColorForUid(peerUid),
          frameIndex: clampFrameIndex(typeof d.frameIndex === 'number' ? d.frameIndex : 0),
          isDrawing,
          strokeIv,
          strokeCiphertext,
          active: d.active === true,
          lastSeenAtMs: lastSeen ?? nowApprox,
          joinedAtMs: toMillis(d.joinedAt) ?? lastSeen ?? nowApprox,
        };
        nextRaw.push(raw);

        if (raw.active && nowApprox - raw.lastSeenAtMs <= PRESENCE_STALE_MS) {
          const prevVer = fetchedProfileVersionByUid.get(peerUid);
          if (prevVer === undefined || (profileVersion > 0 && profileVersion !== prevVer)) {
            fetchedProfileVersionByUid.set(peerUid, profileVersion);
            profileFetchTasks.push({
              uid: peerUid,
              version: profileVersion,
              force: prevVer !== undefined,
            });
          }

          if (isDrawing && strokeIv && strokeCiphertext) {
            const cacheKey = `${sid}:${strokeIv}`;
            if (!strokeCache.has(cacheKey)) {
              decryptTasks.push({ cacheKey, iv: strokeIv, ct: strokeCiphertext });
            }
          }
        }
      });

      latestRawDocs = nextRaw;

      // Trim stroke cache so it never grows unbounded
      if (strokeCache.size > 80) {
        const activeKeys = new Set(
          nextRaw
            .filter((r) => r.isDrawing && r.strokeIv)
            .map((r) => `${r.sessionId}:${r.strokeIv}`)
        );
        for (const k of Array.from(strokeCache.keys())) {
          if (!activeKeys.has(k)) strokeCache.delete(k);
        }
      }

      emitPeers();

      if (decryptTasks.length > 0) {
        Promise.all(
          decryptTasks.map(async ({ cacheKey, iv, ct }) => {
            try {
              const json = await decryptStringWithDek(ct, iv, liveKey.dekBase64);
              const parsed = JSON.parse(json) as LiveStrokePayload;
              if (
                parsed &&
                typeof parsed.frameIndex === 'number' &&
                parsed.stroke &&
                Array.isArray(parsed.stroke.points)
              ) {
                strokeCache.set(cacheKey, parsed);
              } else {
                strokeCache.set(cacheKey, null);
              }
            } catch {
              strokeCache.set(cacheKey, null);
            }
          })
        ).then(() => {
          if (!disposed) emitPeers();
        });
      }

      if (profileFetchTasks.length > 0) {
        Promise.all(
          profileFetchTasks.map((t) => fetchPublicProfile(t.uid, t.force).catch(() => null))
        ).then(() => {
          if (!disposed) emitPeers();
        });
      }
    },
    (err) => {
      onError?.(err);
    }
  );

  // Local staleness expiration sweep (does NOT poll Firestore)
  const expireTimer = window.setInterval(emitPeers, 6000);

  return () => {
    disposed = true;
    window.clearInterval(expireTimer);
    unsub();
  };
}

export async function publishVaultLiveOp(params: {
  vaultId: string;
  uid: string;
  sessionId: string;
  liveKey: VaultLiveKey;
  change:
    | { kind: 'delta'; payload: ElementsDeltaPayload }
    | { kind: 'snapshot'; project: Project }
    | { kind: 'reload' };
}): Promise<{ ok: boolean; overshotLimit?: boolean }> {
  const { vaultId, uid, sessionId, liveKey, change } = params;
  if (!VALID_ID_PATTERN.test(vaultId) || !VALID_ID_PATTERN.test(sessionId)) {
    return { ok: false };
  }

  let kind: 'delta' | 'snapshot' | 'reload' = change.kind;
  const rawJson =
    change.kind === 'delta'
      ? JSON.stringify(change.payload)
      : change.kind === 'snapshot'
        ? JSON.stringify(change.project)
        : JSON.stringify({ ts: Date.now() });

  let encoded = await encodePayloadText(rawJson);
  let encrypted = await encryptStringWithDek(encoded.text, liveKey.dekBase64);

  if (encrypted.ciphertextBase64.length > LIVE_OP_CIPHERTEXT_MAX) {
    return { ok: false, overshotLimit: true };
  }

  const opId = createOpId();
  await setDoc(doc(db, VAULTS_COLLECTION, vaultId, LIVE_OPS_SUBCOLLECTION, opId), {
    id: opId,
    vaultId,
    uid,
    sessionId,
    roomMac: liveKey.roomMac,
    kind,
    encoding: encoded.encoding,
    ivBase64: encrypted.ivBase64,
    ciphertextBase64: encrypted.ciphertextBase64,
    createdAt: serverTimestamp(),
  });

  return { ok: true };
}

export function subscribeVaultLiveOps(params: {
  vaultId: string;
  mySessionId: string;
  liveKey: VaultLiveKey;
  baselineServerUpdatedAtMs: number;
  onOps: (ops: DecodedLiveOp[]) => void;
  onError?: (err: unknown) => void;
}): () => void {
  const { vaultId, mySessionId, liveKey, baselineServerUpdatedAtMs, onOps, onError } = params;
  const q = query(
    collection(db, VAULTS_COLLECTION, vaultId, LIVE_OPS_SUBCOLLECTION),
    where('vaultId', '==', vaultId),
    limit(LIVE_OPS_LIMIT)
  );

  let disposed = false;
  let isFirstSnapshot = true;
  const seenOpIds = new Set<string>();
  const seenQueue: string[] = [];
  let processChain = Promise.resolve();

  const rememberOp = (id: string) => {
    if (seenOpIds.has(id)) return;
    seenOpIds.add(id);
    seenQueue.push(id);
    while (seenQueue.length > MAX_SEEN_OP_IDS) {
      const oldest = seenQueue.shift();
      if (oldest) seenOpIds.delete(oldest);
    }
  };

  const unsub = onSnapshot(
    q,
    (snapshot) => {
      if (disposed) return;
      const first = isFirstSnapshot;
      isFirstSnapshot = false;

      const candidates: Array<{
        id: string;
        sessionId: string;
        uid: string;
        kind: 'delta' | 'snapshot' | 'reload';
        encoding: 'json' | 'gzip';
        ivBase64: string;
        ciphertextBase64: string;
        createdAtMs: number;
      }> = [];

      snapshot.forEach((docSnap) => {
        const id = docSnap.id;
        if (seenOpIds.has(id)) return;
        const d = docSnap.data() as Record<string, unknown>;
        const sid = typeof d.sessionId === 'string' ? d.sessionId : '';
        if (sid === mySessionId) {
          rememberOp(id);
          return;
        }
        if (d.roomMac !== liveKey.roomMac) {
          rememberOp(id);
          return;
        }
        const createdAtMs = toMillis(d.createdAt);
        // On initial snapshot, ignore ops older than or equal to the already-saved encrypted vault snapshot
        if (first && createdAtMs !== null && createdAtMs <= baselineServerUpdatedAtMs) {
          rememberOp(id);
          return;
        }
        const kind = d.kind;
        const encoding = d.encoding;
        if (
          (kind !== 'delta' && kind !== 'snapshot' && kind !== 'reload') ||
          (encoding !== 'json' && encoding !== 'gzip') ||
          typeof d.ivBase64 !== 'string' ||
          typeof d.ciphertextBase64 !== 'string'
        ) {
          rememberOp(id);
          return;
        }
        rememberOp(id);
        candidates.push({
          id,
          sessionId: sid,
          uid: typeof d.uid === 'string' ? d.uid : '',
          kind,
          encoding,
          ivBase64: d.ivBase64,
          ciphertextBase64: d.ciphertextBase64,
          createdAtMs: createdAtMs ?? Date.now(),
        });
      });

      if (candidates.length === 0) return;
      candidates.sort((a, b) => a.createdAtMs - b.createdAtMs || a.id.localeCompare(b.id));

      processChain = processChain.then(async () => {
        if (disposed) return;
        const decoded: DecodedLiveOp[] = [];
        for (const item of candidates) {
          try {
            const plain = await decryptStringWithDek(
              item.ciphertextBase64,
              item.ivBase64,
              liveKey.dekBase64
            );
            const jsonText = await decodePayloadText(plain, item.encoding);
            if (item.kind === 'reload') {
              decoded.push({
                id: item.id,
                sessionId: item.sessionId,
                uid: item.uid,
                kind: 'reload',
                createdAtMs: item.createdAtMs,
              });
            } else if (item.kind === 'delta') {
              const payload = JSON.parse(jsonText) as ElementsDeltaPayload;
              if (
                payload &&
                typeof payload.frameId === 'string' &&
                Array.isArray(payload.added) &&
                Array.isArray(payload.updated) &&
                Array.isArray(payload.removedIds)
              ) {
                decoded.push({
                  id: item.id,
                  sessionId: item.sessionId,
                  uid: item.uid,
                  kind: 'delta',
                  payload,
                  createdAtMs: item.createdAtMs,
                });
              }
            } else if (item.kind === 'snapshot') {
              const project = JSON.parse(jsonText) as Project;
              if (
                project &&
                typeof project.width === 'number' &&
                Array.isArray(project.frames) &&
                Array.isArray(project.layers)
              ) {
                decoded.push({
                  id: item.id,
                  sessionId: item.sessionId,
                  uid: item.uid,
                  kind: 'snapshot',
                  project,
                  createdAtMs: item.createdAtMs,
                });
              }
            }
          } catch {
            // Silently drop ops failing AES-GCM authentication or malformed JSON
          }
        }
        if (!disposed && decoded.length > 0) {
          onOps(decoded);
        }
      });
    },
    (err) => {
      onError?.(err);
    }
  );

  return () => {
    disposed = true;
    unsub();
  };
}

export async function pruneOldVaultLiveOps(vaultId: string): Promise<void> {
  if (!VALID_ID_PATTERN.test(vaultId)) return;
  try {
    const q = query(
      collection(db, VAULTS_COLLECTION, vaultId, LIVE_OPS_SUBCOLLECTION),
      where('vaultId', '==', vaultId),
      limit(LIVE_OPS_LIMIT)
    );
    const snap = await getDocs(q);
    if (snap.size <= LIVE_OPS_PRUNE_THRESHOLD) return;
    const items = snap.docs
      .map((d) => ({
        ref: d.ref,
        createdAtMs: toMillis((d.data() as Record<string, unknown>).createdAt) ?? 0,
      }))
      .sort((a, b) => a.createdAtMs - b.createdAtMs);
    const toDelete = items.slice(0, Math.max(0, items.length - LIVE_OPS_KEEP_RECENT));
    if (toDelete.length === 0) return;
    const batch = writeBatch(db);
    for (const item of toDelete) {
      batch.delete(item.ref);
    }
    await batch.commit();
  } catch {
    // Non-fatal cleanup
  }
}
