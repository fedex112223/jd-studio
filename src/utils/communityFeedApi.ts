import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { Project } from '../types/animation';
import {
  db,
  FIREBASE_DATABASE_ID,
  FIREBASE_PROJECT_ID,
  handleFirestoreError,
  OperationType,
} from './firebaseClient';
import { hydrateBitmaps, renderCompositeCanvas } from './canvasRenderer';
import { evaluateCameraAtFrame } from './audioSync';
import { preloadCustomDynamicBgImage } from './dynamicBackgrounds';

// Constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const FEED_POST_ID_PATTERN = /^[a-zA-Z0-9_-]{4,64}$/;
export const FEED_TITLE_MAX_LENGTH = 80;
export const FEED_DESCRIPTION_MAX_LENGTH = 300;
export const FEED_CREATOR_NAME_MAX_LENGTH = 50;
export const FEED_CREATOR_PHOTO_MAX_LENGTH = 500;
export const FEED_THUMBNAIL_MAX_LENGTH = 180000;
export const FEED_THUMBNAIL_TARGET_LENGTH = 140000;
export const FEED_CHUNK_CHAR_LIMIT = 550000; // rules allow up to 650000
export const FEED_MAX_CHUNKS = 25;
export const FEED_POSTS_PAGE_LIMIT = 60;
export const FEED_REACTIONS_LIMIT = 200;

export type CommunityPostType = 'animation' | 'drawing';
export type CommunityPayloadEncoding = 'gzip-base64' | 'plain';

export interface CommunityPost {
  id: string;
  title: string;
  description: string;
  type: CommunityPostType;
  published: boolean;
  creatorUid: string;
  creatorName: string;
  creatorUsername: string;
  creatorPhoto: string;
  width: number;
  height: number;
  fps: number;
  frameCount: number;
  layerCount: number;
  paperColor: string;
  thumbnailUrl: string;
  chunkCount: number;
  encoding: CommunityPayloadEncoding;
  likesCount: number;
  savesCount: number;
  viewsCount: number;
  createdAtMs: number;
  updatedAtMs: number;
  legacyProjectDataJson?: string;
}

export interface PublishProgress {
  stage: 'preparing' | 'thumbnail' | 'compressing' | 'uploading' | 'finalizing';
  label: string;
  percent: number;
}

export interface ReactionToggleResult {
  active: boolean;
  count: number;
  deleted?: boolean;
}

export interface UserReactionsSnapshot {
  likedIds: Set<string>;
  savedIds: string[];
}

const POSTS_COLLECTION = 'community_posts';
const CHUNKS_SUBCOLLECTION = 'chunks';
const VIEWS_SUBCOLLECTION = 'views';
const PROJECT_CACHE_MAX = 24;
const VIEWED_STORAGE_PREFIX = 'jd_feed_viewed_v1_';
const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._]{1,22}[a-z0-9]$/;

const projectCache = new Map<string, Project>();
const projectInFlight = new Map<string, Promise<Project>>();
const reactionLocks = new Map<string, Promise<ReactionToggleResult>>();
const viewInFlight = new Set<string>();
const viewedSessionCache = new Map<string, Set<string>>();

function getViewedSet(uid: string): Set<string> {
  let set = viewedSessionCache.get(uid);
  if (set) return set;
  set = new Set<string>();
  try {
    const raw = window.localStorage.getItem(`${VIEWED_STORAGE_PREFIX}${uid}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const item of parsed.slice(-400)) {
          if (typeof item === 'string') set.add(item);
        }
      }
    }
  } catch {
    // Ignore storage quota / privacy errors
  }
  viewedSessionCache.set(uid, set);
  return set;
}

function markViewedLocally(uid: string, postId: string): void {
  const set = getViewedSet(uid);
  set.add(postId);
  try {
    const list = Array.from(set).slice(-400);
    window.localStorage.setItem(`${VIEWED_STORAGE_PREFIX}${uid}`, JSON.stringify(list));
  } catch {
    // Ignore storage errors
  }
}

function sanitizeCreatorUsername(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim().replace(/^@+/, '').toLowerCase();
  if (!cleaned || cleaned.includes('..') || !USERNAME_PATTERN.test(cleaned)) return '';
  return cleaned;
}

function cacheProject(postId: string, project: Project): void {
  if (projectCache.has(postId)) {
    projectCache.delete(postId);
  }
  projectCache.set(postId, project);
  while (projectCache.size > PROJECT_CACHE_MAX) {
    const oldestKey = projectCache.keys().next().value;
    if (oldestKey === undefined) break;
    projectCache.delete(oldestKey);
  }
}

export function getCachedCommunityProject(postId: string): Project | null {
  return projectCache.get(postId) ?? null;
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

function sanitizeCreatorPhoto(url: unknown): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > FEED_CREATOR_PHOTO_MAX_LENGTH) return '';
  if (!trimmed.startsWith('https://')) return '';
  return trimmed;
}

function sanitizeThumbnailUrl(url: unknown): string {
  if (typeof url !== 'string') return '';
  if (!url || url.length > FEED_THUMBNAIL_MAX_LENGTH) return '';
  if (
    url.startsWith('data:image/webp;base64,') ||
    url.startsWith('data:image/jpeg;base64,') ||
    url.startsWith('data:image/png;base64,')
  ) {
    return url;
  }
  return '';
}

function generatePostId(): string {
  const timePart = Date.now().toString(36);
  const randBytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(randBytes);
  } else {
    for (let i = 0; i < randBytes.length; i++) {
      randBytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const randPart = Array.from(randBytes, (b) => b.toString(36).padStart(2, '0'))
    .join('')
    .slice(0, 10);
  const id = `post_${timePart}_${randPart}`;
  return id.slice(0, 64);
}

function docToCommunityPost(id: string, d: Record<string, unknown>): CommunityPost | null {
  if (!d || typeof d.title !== 'string') return null;
  const legacyJson = typeof d.projectDataJson === 'string' ? d.projectDataJson : undefined;
  const chunkCount =
    typeof d.chunkCount === 'number' && Number.isFinite(d.chunkCount)
      ? Math.max(0, Math.round(d.chunkCount))
      : legacyJson
        ? 0
        : 0;

  if (chunkCount === 0 && !legacyJson) return null;

  const type: CommunityPostType = d.type === 'drawing' ? 'drawing' : 'animation';
  const encoding: CommunityPayloadEncoding = d.encoding === 'gzip-base64' ? 'gzip-base64' : 'plain';

  return {
    id: typeof d.id === 'string' && FEED_POST_ID_PATTERN.test(d.id) ? d.id : id,
    title: d.title.slice(0, FEED_TITLE_MAX_LENGTH) || 'Sin título',
    description: typeof d.description === 'string' ? d.description.slice(0, FEED_DESCRIPTION_MAX_LENGTH) : '',
    type,
    published: d.published !== false,
    creatorUid: typeof d.creatorUid === 'string' ? d.creatorUid : '',
    creatorName:
      typeof d.creatorName === 'string' && d.creatorName.trim()
        ? d.creatorName.trim().slice(0, FEED_CREATOR_NAME_MAX_LENGTH)
        : 'Creador JD',
    creatorUsername: sanitizeCreatorUsername(d.creatorUsername),
    creatorPhoto: sanitizeCreatorPhoto(d.creatorPhoto),
    width: typeof d.width === 'number' && d.width >= 64 ? Math.round(d.width) : 1080,
    height: typeof d.height === 'number' && d.height >= 64 ? Math.round(d.height) : 1920,
    fps: typeof d.fps === 'number' && d.fps >= 1 ? Math.min(60, d.fps) : 12,
    frameCount: typeof d.frameCount === 'number' && d.frameCount >= 1 ? Math.round(d.frameCount) : 1,
    layerCount: typeof d.layerCount === 'number' && d.layerCount >= 1 ? Math.round(d.layerCount) : 1,
    paperColor:
      typeof d.paperColor === 'string' && d.paperColor.trim()
        ? d.paperColor.trim().slice(0, 32)
        : '#ffffff',
    thumbnailUrl: sanitizeThumbnailUrl(d.thumbnailUrl),
    chunkCount,
    encoding,
    likesCount: typeof d.likesCount === 'number' && d.likesCount >= 0 ? Math.round(d.likesCount) : 0,
    savesCount: typeof d.savesCount === 'number' && d.savesCount >= 0 ? Math.round(d.savesCount) : 0,
    viewsCount: typeof d.viewsCount === 'number' && d.viewsCount >= 0 ? Math.round(d.viewsCount) : 0,
    createdAtMs: toMillis(d.createdAt),
    updatedAtMs: toMillis(d.updatedAt),
    ...(legacyJson ? { legacyProjectDataJson: legacyJson } : {}),
  };
}

function uint8ToBase64(bytes: Uint8Array): string {
  const step = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += step) {
    const slice = bytes.subarray(i, Math.min(i + step, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function base64ToUint8(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function encodeProjectPayload(
  json: string
): Promise<{ encoded: string; encoding: CommunityPayloadEncoding }> {
  if (typeof CompressionStream !== 'undefined' && typeof Response !== 'undefined') {
    try {
      const inputBytes = new TextEncoder().encode(json);
      const stream = new Blob([inputBytes]).stream().pipeThrough(new CompressionStream('gzip'));
      const compressedBuf = await new Response(stream).arrayBuffer();
      const base64 = uint8ToBase64(new Uint8Array(compressedBuf));
      if (base64.length < json.length) {
        return { encoded: base64, encoding: 'gzip-base64' };
      }
    } catch {
      // Fallback to plain JSON
    }
  }
  return { encoded: json, encoding: 'plain' };
}

async function decodeProjectPayload(
  encoded: string,
  encoding: CommunityPayloadEncoding
): Promise<Project> {
  let json = encoded;
  if (encoding === 'gzip-base64') {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Tu navegador no soporta la descompresión de esta publicación.');
    }
    const bytes = base64ToUint8(encoded);
    const stream = new Blob([bytes.buffer as ArrayBuffer])
      .stream()
      .pipeThrough(new DecompressionStream('gzip'));
    const decompressedBuf = await new Response(stream).arrayBuffer();
    json = new TextDecoder().decode(decompressedBuf);
  }
  const parsed = JSON.parse(json) as Project;
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.frames)) {
    throw new Error('Los datos de la publicación están dañados.');
  }
  return parsed;
}

function stripEditorOnlyFields(project: Project, postId: string, title: string): Project {
  const {
    folderId: _folderId,
    onionSkinConfig: _onion,
    guideOverlay: _guide,
    gridSize: _gridSize,
    gridOpacity: _gridOpacity,
    snapToGrid: _snap,
    customBrushes: _brushes,
    masterControllers: _controllers,
    ...rest
  } = project;
  return {
    ...rest,
    id: postId,
    name: title,
  };
}

export function collectProjectBitmapUrls(project: Project, onlyFrameIndex?: number): string[] {
  const urls: string[] = [];
  const seen = new Set<string>();
  const frames = project.frames || [];
  const list =
    typeof onlyFrameIndex === 'number' && frames[onlyFrameIndex]
      ? [frames[onlyFrameIndex]]
      : frames;
  for (const frame of list) {
    if (!frame || !Array.isArray(frame.elements)) continue;
    for (const el of frame.elements) {
      if (el?.dataUrl && !seen.has(el.dataUrl)) {
        seen.add(el.dataUrl);
        urls.push(el.dataUrl);
      }
    }
  }
  return urls;
}

function preloadImageUrlOnce(url: string, timeoutMs = 2000): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (!settled) {
        settled = true;
        resolve();
      }
    };
    const timer = window.setTimeout(done, timeoutMs);
    hydrateBitmaps([url], () => {
      window.clearTimeout(timer);
      done();
    });
    // Also probe via Image if already cached so promise resolves promptly
    const probe = new Image();
    probe.onload = () => {
      window.clearTimeout(timer);
      window.setTimeout(done, 16);
    };
    probe.onerror = () => {
      window.clearTimeout(timer);
      done();
    };
    probe.src = url;
  });
}

export async function renderCompressedFeedThumbnail(project: Project): Promise<string> {
  if (typeof document === 'undefined') return '';
  const srcW = Math.max(64, Math.round(project.width || 800));
  const srcH = Math.max(64, Math.round(project.height || 600));

  const urls = collectProjectBitmapUrls(project, 0);
  if (urls.length > 0) {
    await Promise.all(urls.map((u) => preloadImageUrlOnce(u, 1500)));
  }
  if (project.dynamicBackground?.customMeta?.imageDataUrl) {
    await new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (!done) {
          done = true;
          resolve();
        }
      };
      const t = window.setTimeout(finish, 1500);
      void preloadCustomDynamicBgImage(project.dynamicBackground!.customMeta!.imageDataUrl, () => {
        window.clearTimeout(t);
        finish();
      });
    });
  }

  const fullCanvas = document.createElement('canvas');
  fullCanvas.width = srcW;
  fullCanvas.height = srcH;
  const ctx = fullCanvas.getContext('2d');
  if (!ctx) return '';

  const cameraTransform = project.cameraEnabled ? evaluateCameraAtFrame(project, 0) : undefined;
  renderCompositeCanvas(ctx, srcW, srcH, {
    paperColor: project.paperColor,
    paperCheckerboard: project.paperCheckerboard || project.paperColor === 'transparent',
    layers: project.layers || [],
    frames: project.frames || [],
    currentFrameIndex: 0,
    onionSkin: false,
    showGrid: false,
    compositorNodes: project.compositorNodes,
    multiplaneCamera: project.multiplaneCamera,
    cameraTransform,
    dynamicBackground: project.dynamicBackground,
    liveTimeSec: 0,
    liveFast: false,
  });

  const maxEdges = [560, 420, 300];
  const attempts: Array<{ mime: string; quality: number }> = [
    { mime: 'image/webp', quality: 0.82 },
    { mime: 'image/webp', quality: 0.66 },
    { mime: 'image/jpeg', quality: 0.8 },
    { mime: 'image/jpeg', quality: 0.6 },
    { mime: 'image/jpeg', quality: 0.45 },
  ];

  let smallest = '';
  for (const maxEdge of maxEdges) {
    const scale = Math.min(1, maxEdge / Math.max(srcW, srcH));
    const outW = Math.max(64, Math.round(srcW * scale));
    const outH = Math.max(64, Math.round(srcH * scale));
    const out = document.createElement('canvas');
    out.width = outW;
    out.height = outH;
    const oCtx = out.getContext('2d');
    if (!oCtx) continue;
    oCtx.imageSmoothingEnabled = true;
    oCtx.imageSmoothingQuality = 'high';
    oCtx.drawImage(fullCanvas, 0, 0, outW, outH);

    for (const attempt of attempts) {
      const dataUrl = out.toDataURL(attempt.mime, attempt.quality);
      if (!dataUrl || dataUrl.startsWith('data:,')) continue;
      if (!smallest || dataUrl.length < smallest.length) {
        smallest = dataUrl;
      }
      if (dataUrl.length <= FEED_THUMBNAIL_TARGET_LENGTH) {
        return sanitizeThumbnailUrl(dataUrl);
      }
    }
  }

  return smallest.length <= FEED_THUMBNAIL_MAX_LENGTH ? sanitizeThumbnailUrl(smallest) : '';
}

export async function publishCommunityPost(
  user: {
    uid: string;
    displayName?: string | null;
    username?: string | null;
    photoURL?: string | null;
    emailVerified?: boolean;
  },
  project: Project,
  rawTitle: string,
  rawDescription: string,
  onProgress?: (progress: PublishProgress) => void
): Promise<CommunityPost> {
  if (!user.uid || user.emailVerified !== true) {
    throw new Error('Debes iniciar sesión con una cuenta de Google verificada para publicar.');
  }

  const title = rawTitle.trim().slice(0, FEED_TITLE_MAX_LENGTH);
  if (!title) {
    throw new Error('Escribe un título para tu publicación.');
  }
  const description = rawDescription.trim().slice(0, FEED_DESCRIPTION_MAX_LENGTH);

  onProgress?.({ stage: 'preparing', label: 'Preparando obra...', percent: 10 });
  const postId = generatePostId();
  const cleanProject = stripEditorOnlyFields(project, postId, title);

  onProgress?.({ stage: 'thumbnail', label: 'Generando portada...', percent: 25 });
  let thumbnailUrl = '';
  try {
    thumbnailUrl = await renderCompressedFeedThumbnail(cleanProject);
  } catch {
    thumbnailUrl = '';
  }

  onProgress?.({ stage: 'compressing', label: 'Comprimiendo proyecto...', percent: 45 });
  const json = JSON.stringify(cleanProject);
  const { encoded, encoding } = await encodeProjectPayload(json);

  const chunks: string[] = [];
  for (let i = 0; i < encoded.length; i += FEED_CHUNK_CHAR_LIMIT) {
    chunks.push(encoded.slice(i, i + FEED_CHUNK_CHAR_LIMIT));
  }
  if (chunks.length === 0) {
    chunks.push('{}');
  }
  if (chunks.length > FEED_MAX_CHUNKS) {
    throw new Error(
      'Esta obra supera el tamaño máximo permitido para el feed (aprox. 10 MB comprimidos). Reduce la resolución, el audio o la cantidad de capas con mapa de bits.'
    );
  }

  const width = Math.max(64, Math.min(4096, Math.round(cleanProject.width || 800)));
  const height = Math.max(64, Math.min(4096, Math.round(cleanProject.height || 600)));
  const fps = Math.max(1, Math.min(60, Number(cleanProject.fps) || 12));
  const frameCount = Math.max(1, Math.min(5000, Math.round(cleanProject.frames?.length || 1)));
  const layerCount = Math.max(1, Math.min(200, Math.round(cleanProject.layers?.length || 1)));
  const paperColor = (cleanProject.paperColor || '#ffffff').trim().slice(0, 32) || '#ffffff';
  const type: CommunityPostType = cleanProject.mode === 'drawing' ? 'drawing' : 'animation';
  const creatorName =
    (user.displayName || 'Creador JD').trim().slice(0, FEED_CREATOR_NAME_MAX_LENGTH) || 'Creador JD';
  const creatorUsername = sanitizeCreatorUsername(user.username);
  const creatorPhoto = sanitizeCreatorPhoto(user.photoURL);

  const postRef = doc(db, POSTS_COLLECTION, postId);
  const uploadedChunkIndices: number[] = [];
  let postCreated = false;

  try {
    onProgress?.({ stage: 'uploading', label: 'Creando publicación...', percent: 55 });
    await setDoc(postRef, {
      id: postId,
      title,
      description,
      type,
      published: false,
      creatorUid: user.uid,
      creatorName,
      creatorUsername,
      creatorPhoto,
      width,
      height,
      fps,
      frameCount,
      layerCount,
      paperColor,
      thumbnailUrl,
      chunkCount: chunks.length,
      encoding,
      likesCount: 0,
      savesCount: 0,
      viewsCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    postCreated = true;

    const batchSize = 3;
    for (let start = 0; start < chunks.length; start += batchSize) {
      const end = Math.min(chunks.length, start + batchSize);
      const batch = writeBatch(db);
      for (let i = start; i < end; i++) {
        const chunkRef = doc(db, POSTS_COLLECTION, postId, CHUNKS_SUBCOLLECTION, String(i));
        batch.set(chunkRef, {
          postId,
          chunkIndex: i,
          creatorUid: user.uid,
          data: chunks[i],
          createdAt: serverTimestamp(),
        });
      }
      const pct = 55 + Math.round((end / chunks.length) * 35);
      onProgress?.({
        stage: 'uploading',
        label: `Subiendo parte ${end} de ${chunks.length}...`,
        percent: pct,
      });
      await batch.commit();
      for (let i = start; i < end; i++) {
        uploadedChunkIndices.push(i);
      }
    }

    onProgress?.({ stage: 'finalizing', label: 'Publicando en el feed...', percent: 95 });
    await updateDoc(postRef, {
      published: true,
      updatedAt: serverTimestamp(),
    });

    cacheProject(postId, cleanProject);
    const now = Date.now();
    return {
      id: postId,
      title,
      description,
      type,
      published: true,
      creatorUid: user.uid,
      creatorName,
      creatorUsername,
      creatorPhoto,
      width,
      height,
      fps,
      frameCount,
      layerCount,
      paperColor,
      thumbnailUrl,
      chunkCount: chunks.length,
      encoding,
      likesCount: 0,
      savesCount: 0,
      viewsCount: 0,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    if (postCreated) {
      try {
        for (const idx of uploadedChunkIndices) {
          await deleteDoc(doc(db, POSTS_COLLECTION, postId, CHUNKS_SUBCOLLECTION, String(idx)));
        }
        await deleteDoc(postRef);
      } catch {
        // Best-effort cleanup of staged draft
      }
    }
    handleFirestoreError(error, OperationType.CREATE, `${POSTS_COLLECTION}/${postId}`);
  }
}

export async function fetchPublishedCommunityPosts(
  maxCount: number = FEED_POSTS_PAGE_LIMIT
): Promise<CommunityPost[]> {
  try {
    const q = query(
      collection(db, POSTS_COLLECTION),
      where('published', '==', true),
      limit(maxCount)
    );
    const snapshot = await getDocs(q);
    const posts: CommunityPost[] = [];
    snapshot.forEach((docSnap) => {
      const parsed = docToCommunityPost(docSnap.id, docSnap.data() as Record<string, unknown>);
      if (parsed && parsed.published) {
        posts.push(parsed);
      }
    });
    posts.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return posts;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, POSTS_COLLECTION);
  }
}

export async function fetchUserCommunityPosts(
  uid: string,
  maxCount: number = FEED_POSTS_PAGE_LIMIT
): Promise<CommunityPost[]> {
  if (!uid) return [];
  try {
    const q = query(
      collection(db, POSTS_COLLECTION),
      where('creatorUid', '==', uid),
      limit(maxCount)
    );
    const snapshot = await getDocs(q);
    const posts: CommunityPost[] = [];
    snapshot.forEach((docSnap) => {
      const parsed = docToCommunityPost(docSnap.id, docSnap.data() as Record<string, unknown>);
      if (parsed && parsed.published) {
        posts.push(parsed);
      }
    });
    posts.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return posts;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, POSTS_COLLECTION);
  }
}

export async function fetchUserReactions(uid: string): Promise<UserReactionsSnapshot> {
  if (!uid) {
    return { likedIds: new Set<string>(), savedIds: [] };
  }
  const likedPath = `users/${uid}/liked_posts`;
  const savedPath = `users/${uid}/saved_posts`;
  try {
    const [likedSnap, savedSnap] = await Promise.all([
      getDocs(query(collection(db, likedPath), limit(FEED_REACTIONS_LIMIT))),
      getDocs(query(collection(db, savedPath), orderBy('savedAt', 'desc'), limit(FEED_REACTIONS_LIMIT))),
    ]);
    const likedIds = new Set<string>();
    likedSnap.forEach((d) => likedIds.add(d.id));
    const savedIds: string[] = [];
    savedSnap.forEach((d) => savedIds.push(d.id));
    return { likedIds, savedIds };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, likedPath);
  }
}

export async function fetchCommunityPostsByIds(
  postIds: string[],
  knownPosts: Map<string, CommunityPost>
): Promise<CommunityPost[]> {
  const missing = postIds.filter((id) => FEED_POST_ID_PATTERN.test(id) && !knownPosts.has(id));
  const fetched = new Map<string, CommunityPost>();

  if (missing.length > 0) {
    const results = await Promise.all(
      missing.slice(0, 40).map(async (id) => {
        try {
          const snap = await getDoc(doc(db, POSTS_COLLECTION, id));
          if (!snap.exists()) return null;
          const parsed = docToCommunityPost(snap.id, snap.data() as Record<string, unknown>);
          return parsed && parsed.published ? parsed : null;
        } catch {
          return null;
        }
      })
    );
    for (const post of results) {
      if (post) fetched.set(post.id, post);
    }
  }

  const ordered: CommunityPost[] = [];
  for (const id of postIds) {
    const found = knownPosts.get(id) ?? fetched.get(id);
    if (found) ordered.push(found);
  }
  return ordered;
}

export async function loadCommunityPostProject(post: CommunityPost): Promise<Project> {
  const cached = projectCache.get(post.id);
  if (cached) return cached;

  const existingPromise = projectInFlight.get(post.id);
  if (existingPromise) return existingPromise;

  const task = (async (): Promise<Project> => {
    if (post.legacyProjectDataJson) {
      const parsed = JSON.parse(post.legacyProjectDataJson) as Project;
      cacheProject(post.id, parsed);
      return parsed;
    }

    const chunksPath = `${POSTS_COLLECTION}/${post.id}/${CHUNKS_SUBCOLLECTION}`;
    try {
      const q = query(
        collection(db, chunksPath),
        where('postId', '==', post.id),
        limit(FEED_MAX_CHUNKS + 5)
      );
      const snap = await getDocs(q);
      const items: Array<{ index: number; data: string }> = [];
      snap.forEach((d) => {
        const raw = d.data() as Record<string, unknown>;
        if (typeof raw.data === 'string') {
          items.push({
            index: typeof raw.chunkIndex === 'number' ? raw.chunkIndex : Number(d.id) || 0,
            data: raw.data,
          });
        }
      });
      if (items.length === 0) {
        throw new Error('No se encontraron los datos de esta publicación.');
      }
      items.sort((a, b) => a.index - b.index);
      const combined = items.map((item) => item.data).join('');
      const project = await decodeProjectPayload(combined, post.encoding);
      cacheProject(post.id, project);
      return project;
    } catch (error) {
      if (error instanceof Error && error.message.includes('No se encontraron')) {
        throw error;
      }
      handleFirestoreError(error, OperationType.LIST, chunksPath);
    }
  })().finally(() => {
    projectInFlight.delete(post.id);
  });

  projectInFlight.set(post.id, task);
  return task;
}

async function runAtomicReaction(
  kind: 'like' | 'save',
  postId: string,
  uid: string,
  desiredState?: boolean
): Promise<ReactionToggleResult> {
  if (!uid || !FEED_POST_ID_PATTERN.test(postId)) {
    throw new Error('Solicitud de reacción inválida.');
  }
  const lockKey = `${kind}:${postId}:${uid}`;
  const inFlight = reactionLocks.get(lockKey);
  if (inFlight) return inFlight;

  const subcollection = kind === 'like' ? 'liked_posts' : 'saved_posts';
  const countField = kind === 'like' ? 'likesCount' : 'savesCount';
  const timestampField = kind === 'like' ? 'likedAt' : 'savedAt';
  const postPath = `${POSTS_COLLECTION}/${postId}`;
  const reactPath = `users/${uid}/${subcollection}/${postId}`;

  const task = (async (): Promise<ReactionToggleResult> => {
    try {
      return await runTransaction(db, async (tx) => {
        const postRef = doc(db, POSTS_COLLECTION, postId);
        const reactRef = doc(db, 'users', uid, subcollection, postId);
        const [postSnap, reactSnap] = await Promise.all([tx.get(postRef), tx.get(reactRef)]);

        if (!postSnap.exists()) {
          if (reactSnap.exists() && desiredState !== true) {
            tx.delete(reactRef);
          }
          return { active: false, count: 0, deleted: true };
        }

        const postData = postSnap.data() as Record<string, unknown>;
        const currentCount =
          typeof postData[countField] === 'number' && (postData[countField] as number) >= 0
            ? Math.round(postData[countField] as number)
            : 0;
        const currentlyActive = reactSnap.exists();
        const nextActive = typeof desiredState === 'boolean' ? desiredState : !currentlyActive;

        if (nextActive === currentlyActive) {
          return { active: currentlyActive, count: currentCount };
        }

        if (nextActive) {
          tx.set(reactRef, {
            postId,
            [timestampField]: serverTimestamp(),
          });
          tx.update(postRef, {
            [countField]: currentCount + 1,
            updatedAt: serverTimestamp(),
          });
          return { active: true, count: currentCount + 1 };
        }

        if (currentCount <= 0) {
          return { active: currentlyActive, count: 0 };
        }

        tx.delete(reactRef);
        tx.update(postRef, {
          [countField]: currentCount - 1,
          updatedAt: serverTimestamp(),
        });
        return { active: false, count: currentCount - 1 };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${postPath} <-> ${reactPath}`);
    }
  })().finally(() => {
    reactionLocks.delete(lockKey);
  });

  reactionLocks.set(lockKey, task);
  return task;
}

export function toggleLikeCommunityPost(
  postId: string,
  uid: string,
  desiredState?: boolean
): Promise<ReactionToggleResult> {
  return runAtomicReaction('like', postId, uid, desiredState);
}

export function toggleSaveCommunityPost(
  postId: string,
  uid: string,
  desiredState?: boolean
): Promise<ReactionToggleResult> {
  return runAtomicReaction('save', postId, uid, desiredState);
}

export async function recordCommunityPostView(
  postId: string,
  uid: string | null
): Promise<number | null> {
  if (!uid || !FEED_POST_ID_PATTERN.test(postId)) return null;
  if (getViewedSet(uid).has(postId)) return null;
  const key = `${uid}:${postId}`;
  if (viewInFlight.has(key)) return null;
  viewInFlight.add(key);

  try {
    const postRef = doc(db, POSTS_COLLECTION, postId);
    const viewRef = doc(db, POSTS_COLLECTION, postId, VIEWS_SUBCOLLECTION, uid);
    const nextCount = await runTransaction(db, async (tx) => {
      const [postSnap, viewSnap] = await Promise.all([tx.get(postRef), tx.get(viewRef)]);
      if (!postSnap.exists()) return null;
      const data = postSnap.data() as Record<string, unknown>;
      if (data.published !== true) return null;
      const current =
        typeof data.viewsCount === 'number' && Number.isFinite(data.viewsCount) && data.viewsCount >= 0
          ? Math.round(data.viewsCount)
          : 0;
      if (viewSnap.exists()) return current;
      const next = current + 1;
      tx.set(viewRef, {
        postId,
        viewerUid: uid,
        viewedAt: serverTimestamp(),
      });
      tx.update(postRef, {
        viewsCount: next,
        updatedAt: serverTimestamp(),
      });
      return next;
    });
    markViewedLocally(uid, postId);
    return nextCount;
  } catch {
    // Non-blocking: view counter silently skips if offline or rules not yet updated
    return null;
  } finally {
    viewInFlight.delete(key);
  }
}

export async function deleteCommunityPost(post: CommunityPost): Promise<void> {
  if (!FEED_POST_ID_PATTERN.test(post.id)) {
    throw new Error('Identificador de publicación inválido.');
  }
  const postRef = doc(db, POSTS_COLLECTION, post.id);
  try {
    const chunkCount = Math.max(0, Math.min(FEED_MAX_CHUNKS, post.chunkCount));
    const batch = writeBatch(db);
    for (let i = 0; i < chunkCount; i++) {
      batch.delete(doc(db, POSTS_COLLECTION, post.id, CHUNKS_SUBCOLLECTION, String(i)));
    }
    batch.delete(postRef);
    await batch.commit();
    projectCache.delete(post.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${POSTS_COLLECTION}/${post.id}`);
  }
}

export function formatCommunityFeedError(error: unknown): {
  message: string;
  isPermissionDenied: boolean;
  isQuotaExceeded: boolean;
  rulesConsoleUrl?: string;
  upgradeUrl?: string;
} {
  let raw = error instanceof Error ? error.message : String(error || '');
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed && typeof parsed.error === 'string') {
      raw = parsed.error;
    }
  } catch {
    // Plain error message
  }

  const lower = raw.toLowerCase();

  if (lower.includes('quota exceeded') || lower.includes('resource-exhausted')) {
    return {
      message:
        'Se alcanzó el límite diario gratuito de Firestore. La cuota se reinicia mañana a la medianoche (hora del Pacífico).',
      isPermissionDenied: false,
      isQuotaExceeded: true,
      upgradeUrl: `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/firestore/databases/${FIREBASE_DATABASE_ID}/data?openUpgradeDialog=true`,
    };
  }

  if (lower.includes('missing or insufficient permissions') || lower.includes('permission-denied')) {
    return {
      message:
        'Permiso denegado en Firestore. Asegúrate de haber iniciado sesión con Google y de haber publicado las reglas actualizadas de firestore.rules en tu proyecto de Firebase.',
      isPermissionDenied: true,
      isQuotaExceeded: false,
      rulesConsoleUrl: `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/firestore/databases/${FIREBASE_DATABASE_ID}/rules`,
    };
  }

  if (lower.includes('the client is offline') || lower.includes('unavailable') || lower.includes('network')) {
    return {
      message: 'No hay conexión con el servidor en este momento. Verifica tu internet e inténtalo de nuevo.',
      isPermissionDenied: false,
      isQuotaExceeded: false,
    };
  }

  return {
    message: raw || 'Ocurrió un error al comunicar con el feed.',
    isPermissionDenied: false,
    isQuotaExceeded: false,
  };
}

export function formatRelativeTimeEs(timestampMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 45) return 'ahora';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `hace ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `hace ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `hace ${diffDays} d`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `hace ${diffMonths} mes${diffMonths === 1 ? '' : 'es'}`;
  const diffYears = Math.floor(diffMonths / 12);
  return `hace ${diffYears} año${diffYears === 1 ? '' : 's'}`;
}

export function formatCompactCount(count: number): string {
  const n = Math.max(0, Math.round(count));
  if (n < 1000) return String(n);
  if (n < 1000000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '')} mil`;
  return `${(n / 1000000).toFixed(1).replace(/\.0$/, '')} M`;
}
