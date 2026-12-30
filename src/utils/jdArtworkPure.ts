import type { MaterialCategory, MaterialItem } from '../types/animation.ts';

export interface JdArtworkMaterialItem {
  id: string;
  title: string;
  category: string;
  studioCategory: MaterialCategory;
  imageUrl: string;
  thumbnailUrl: string;
  author: string;
  authorHandle?: string;
  width: number;
  height: number;
  format: 'png' | 'webp' | 'svg' | 'json' | 'jpg';
  tags: string[];
  description: string;
  requiresToken: boolean;
  creatorOnly: boolean;
  downloadsCount: number;
  likesCount: number;
  createdAt: string;
  updatedAt: string;
  sourcePageUrl?: string;
}

export interface JdArtworkMaterialsResponse {
  ok: boolean;
  configured: boolean;
  reason?: 'not_configured' | 'upstream_error' | 'upstream_unreachable' | 'unauthorized';
  error?: string;
  sourceApp: string;
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
  categories: string[];
  items: JdArtworkMaterialItem[];
  upstreamStatus?: number;
  checkedAt: number;
}

export interface ArtworkSessionTokenCheckInput {
  userEmail?: string | null;
  emailVerified?: boolean;
  creatorEmail?: string;
  redeemedThemesCount?: number;
  redeemedFontsCount?: number;
  manualTokenActive?: boolean;
  manualTokenCode?: string | null;
  sessionToken?: string | null;
  sessionExpiresAt?: string | number | null;
  hasApiTokenConfigured?: boolean;
}

export interface ArtworkSessionTokenStatus {
  creatorSessionActive: boolean;
  signedInVerified: boolean;
  tokenActive: boolean;
  accessGranted: boolean;
  activeTokenLabel: string;
  redeemedTotal: number;
  summaryText: string;
}

export interface ParsedRedeemAccessTokenResult {
  ok: boolean;
  status: number;
  sessionToken?: string;
  expiresAt?: string | number | null;
  error?: string;
  reason?: 'unauthorized' | 'upstream_error' | 'upstream_unreachable';
}

export interface ParsedVerifyAccessTokenResult {
  valid: boolean;
  status: number;
  unauthorized: boolean;
  expiresAt?: string | number | null;
  error?: string;
}

const BLOCKED_HOSTNAMES = new Set([
  'metadata.google.internal',
  'metadata',
  '169.254.169.254',
  '0.0.0.0',
]);

export const DEFAULT_CREATOR_EMAIL = 'jonascapo283@gmail.com';
export const DEFAULT_JD_ARTWORK_BASE_URL =
  'https://ais-pre-fa4242cjrmmhejr6ejiziq-530696299416.us-east5.run.app';

export function normalizeJdArtworkApiBaseUrl(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const trimmed = String(raw || '').trim();
  if (!trimmed) {
    return { valid: true, normalized: '' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        valid: false,
        normalized: '',
        error: 'La URL de JD Artwork debe iniciar con https:// o http://.',
      };
    }
    if (parsed.username || parsed.password) {
      return {
        valid: false,
        normalized: '',
        error: 'No incluyas credenciales dentro de la URL.',
      };
    }
    const hostname = parsed.hostname.toLowerCase();
    if (BLOCKED_HOSTNAMES.has(hostname) || hostname.startsWith('169.254.')) {
      return {
        valid: false,
        normalized: '',
        error: 'El host de destino no está permitido.',
      };
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    const normalized = `${parsed.protocol}//${parsed.host}${cleanPath === '/' ? '' : cleanPath}`;
    return { valid: true, normalized };
  } catch {
    return {
      valid: false,
      normalized: '',
      error: `Formato de URL inválido. Ejemplo válido: ${DEFAULT_JD_ARTWORK_BASE_URL}`,
    };
  }
}

export function resolveEffectiveJdArtworkBaseUrl(configuredUrl?: string | null): string {
  const check = normalizeJdArtworkApiBaseUrl(String(configuredUrl || ''));
  if (check.valid && check.normalized) {
    return check.normalized;
  }
  return DEFAULT_JD_ARTWORK_BASE_URL;
}

export function parseJdArtworkExpiresAtMs(expiresAt: unknown): number | null {
  if (expiresAt === null || expiresAt === undefined || expiresAt === '') return null;
  if (typeof expiresAt === 'number') {
    if (!Number.isFinite(expiresAt) || expiresAt <= 0) return null;
    // Support seconds or milliseconds
    return expiresAt < 1e12 ? expiresAt * 1000 : expiresAt;
  }
  if (typeof expiresAt === 'string') {
    const trimmed = expiresAt.trim();
    if (!trimmed) return null;
    const asNum = Number(trimmed);
    if (Number.isFinite(asNum) && asNum > 0) {
      return asNum < 1e12 ? asNum * 1000 : asNum;
    }
    const parsedMs = Date.parse(trimmed);
    return Number.isFinite(parsedMs) ? parsedMs : null;
  }
  return null;
}

export function isJdArtworkSessionExpired(
  expiresAt: unknown,
  nowMs: number = Date.now()
): boolean {
  const ms = parseJdArtworkExpiresAtMs(expiresAt);
  if (ms === null) return false;
  return ms <= nowMs;
}

export function resolveJdArtworkAssetUrl(rawUrl: string, apiBaseUrl: string): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:image/')) return trimmed;
  try {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return trimmed;
    }
    if (apiBaseUrl) {
      const base = apiBaseUrl.replace(/\/+$/, '');
      const rel = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
      return `${base}${rel}`;
    }
    return trimmed;
  } catch {
    return trimmed;
  }
}

export function mapArtworkCategoryToStudioCategory(rawCategory: string): MaterialCategory {
  const normalized = String(rawCategory || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();

  if (normalized.includes('boca') || normalized.includes('mouth') || normalized.includes('lip')) {
    return 'Bocas';
  }
  if (normalized.includes('ojo') || normalized.includes('eye') || normalized.includes('mirada')) {
    return 'Ojos';
  }
  if (
    normalized.includes('cara') ||
    normalized.includes('rostro') ||
    normalized.includes('cabeza') ||
    normalized.includes('face') ||
    normalized.includes('head')
  ) {
    return 'Caras';
  }
  if (
    normalized.includes('cuerpo') ||
    normalized.includes('body') ||
    normalized.includes('torso') ||
    normalized.includes('pose') ||
    normalized.includes('personaje')
  ) {
    return 'Cuerpos';
  }
  if (normalized.includes('fondo') || normalized.includes('background') || normalized.includes('escenario')) {
    return 'Fondos Dinámicos';
  }
  return 'Otros';
}

function normalizeMaterialFormat(raw: unknown): JdArtworkMaterialItem['format'] {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'webp' || val === 'svg' || val === 'json' || val === 'jpg' || val === 'jpeg') {
    return val === 'jpeg' ? 'jpg' : val;
  }
  return 'png';
}

function clampDim(val: unknown, fallback: number): number {
  const num = Math.round(Number(val));
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.max(32, Math.min(4096, num));
}

export function normalizeJdArtworkMaterialItem(
  raw: any,
  index: number,
  apiBaseUrl: string
): JdArtworkMaterialItem | null {
  if (!raw || typeof raw !== 'object') return null;

  const id = String(raw.id || raw.materialId || raw._id || `jdaw-${index}`).trim();
  const title = String(raw.title || raw.name || raw.label || 'Material sin título').trim().slice(0, 90);
  const rawImage = String(raw.imageUrl || raw.dataUrl || raw.url || raw.assetUrl || raw.thumbnailUrl || '').trim();
  const rawThumb = String(raw.thumbnailUrl || raw.previewUrl || rawImage).trim();
  const imageUrl = resolveJdArtworkAssetUrl(rawImage, apiBaseUrl);
  const thumbnailUrl = resolveJdArtworkAssetUrl(rawThumb, apiBaseUrl) || imageUrl;

  if (!id || !imageUrl) return null;

  const category = String(raw.category || raw.tipo || 'Otros').trim().slice(0, 40) || 'Otros';
  const tags = Array.isArray(raw.tags)
    ? raw.tags.map((t: unknown) => String(t || '').trim()).filter(Boolean).slice(0, 10)
    : [];

  return {
    id,
    title: title || 'Material JD Artwork',
    category,
    studioCategory: mapArtworkCategoryToStudioCategory(category),
    imageUrl,
    thumbnailUrl,
    author: String(raw.author || raw.creatorName || 'JD Artwork').trim().slice(0, 50) || 'JD Artwork',
    authorHandle: typeof raw.authorHandle === 'string' ? raw.authorHandle.trim().slice(0, 40) : undefined,
    width: clampDim(raw.width, 512),
    height: clampDim(raw.height, 512),
    format: normalizeMaterialFormat(raw.format),
    tags,
    description: String(raw.description || '').trim().slice(0, 240),
    requiresToken: Boolean(raw.requiresToken || raw.premium || raw.tokenRequired),
    creatorOnly: Boolean(raw.creatorOnly),
    downloadsCount: Math.max(0, Math.round(Number(raw.downloadsCount ?? raw.downloads ?? 0) || 0)),
    likesCount: Math.max(0, Math.round(Number(raw.likesCount ?? raw.likes ?? 0) || 0)),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : '',
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : '',
    sourcePageUrl: typeof raw.sourcePageUrl === 'string' ? raw.sourcePageUrl : undefined,
  };
}

export function parseJdArtworkMaterialsPayload(
  payload: unknown,
  apiBaseUrl: string
): Omit<JdArtworkMaterialsResponse, 'ok' | 'configured' | 'checkedAt'> {
  const obj = (payload && typeof payload === 'object' ? payload : {}) as Record<string, any>;
  const rawList: any[] = Array.isArray(payload)
    ? payload
    : Array.isArray(obj.items)
    ? obj.items
    : Array.isArray(obj.materials)
    ? obj.materials
    : Array.isArray(obj.data)
    ? obj.data
    : [];

  const items: JdArtworkMaterialItem[] = [];
  const seenIds = new Set<string>();
  for (let i = 0; i < rawList.length; i++) {
    const normalized = normalizeJdArtworkMaterialItem(rawList[i], i, apiBaseUrl);
    if (!normalized || seenIds.has(normalized.id)) continue;
    seenIds.add(normalized.id);
    items.push(normalized);
  }

  const explicitCategories = Array.isArray(obj.categories)
    ? obj.categories.map((c: unknown) => String(c || '').trim()).filter(Boolean)
    : [];
  const derivedCategories = Array.from(
    new Set([...explicitCategories, ...items.map((item) => item.category)])
  );

  const page = Math.max(1, Math.round(Number(obj.page) || 1));
  const limit = Math.max(1, Math.round(Number(obj.limit) || items.length || 24));
  const total = Math.max(items.length, Math.round(Number(obj.total) || items.length));
  const hasMore =
    typeof obj.hasMore === 'boolean' ? obj.hasMore : page * limit < total;

  return {
    sourceApp: String(obj.sourceApp || 'jd-artwork'),
    page,
    limit,
    total,
    hasMore,
    categories: derivedCategories,
    items,
  };
}

export function evaluateArtworkSessionAndToken(
  input: ArtworkSessionTokenCheckInput
): ArtworkSessionTokenStatus {
  const creatorEmail = (input.creatorEmail || DEFAULT_CREATOR_EMAIL).trim().toLowerCase();
  const normalizedEmail = (input.userEmail || '').trim().toLowerCase();
  const signedInVerified = Boolean(normalizedEmail && input.emailVerified);
  const creatorSessionActive = Boolean(signedInVerified && normalizedEmail === creatorEmail);

  const redeemedTotal =
    Math.max(0, Math.round(Number(input.redeemedThemesCount) || 0)) +
    Math.max(0, Math.round(Number(input.redeemedFontsCount) || 0));

  const manualCode = String(input.manualTokenCode || '').trim().toUpperCase();
  const cleanSessionToken = String(input.sessionToken || '').trim();
  const sessionActive =
    cleanSessionToken.length > 0 && !isJdArtworkSessionExpired(input.sessionExpiresAt);
  const manualActive =
    sessionActive || Boolean(input.manualTokenActive && manualCode.length >= 3);

  const tokenActive = manualActive || redeemedTotal > 0;
  const accessGranted = creatorSessionActive || tokenActive;

  let activeTokenLabel = 'Sin token activo';
  if (sessionActive && manualCode) {
    activeTokenLabel = `Token ${manualCode}`;
  } else if (sessionActive) {
    activeTokenLabel = 'Sesión JD Artwork activa';
  } else if (manualActive) {
    activeTokenLabel = `Token ${manualCode}`;
  } else if (redeemedTotal > 0) {
    activeTokenLabel = `${redeemedTotal} token${redeemedTotal === 1 ? '' : 'es'} activo${redeemedTotal === 1 ? '' : 's'}`;
  }

  let summaryText = 'Sin sesión de creador ni token activo';
  if (creatorSessionActive && tokenActive) {
    summaryText = `Sesión de creador activa · ${activeTokenLabel}`;
  } else if (creatorSessionActive) {
    summaryText = 'Sesión de creador activa';
  } else if (tokenActive) {
    summaryText = `Token verificado (${activeTokenLabel})`;
  }

  return {
    creatorSessionActive,
    signedInVerified,
    tokenActive,
    accessGranted,
    activeTokenLabel,
    redeemedTotal,
    summaryText,
  };
}

/**
 * Normal users must present an active, verified JD Artwork access token / sessionToken in the carousel;
 * creator sessions bypass the token prompt automatically.
 */
export function hasValidArtworkAccessToken(params: {
  creatorSessionActive: boolean;
  manualTokenActive: boolean;
  manualTokenCode?: string | null;
  sessionToken?: string | null;
  sessionExpiresAt?: string | number | null;
  nowMs?: number;
}): boolean {
  if (params.creatorSessionActive) return true;
  const cleanSession = String(params.sessionToken || '').trim();
  if (cleanSession.length > 0 && !isJdArtworkSessionExpired(params.sessionExpiresAt, params.nowMs)) {
    return true;
  }
  const cleanCode = String(params.manualTokenCode || '').trim().toUpperCase();
  return Boolean(params.manualTokenActive && cleanCode.length >= 3);
}

export function parseRedeemAccessTokenResponse(
  status: number,
  payload: unknown
): ParsedRedeemAccessTokenResult {
  const obj = (payload && typeof payload === 'object' ? payload : {}) as Record<string, any>;
  const sessionToken = typeof obj.sessionToken === 'string' ? obj.sessionToken.trim() : '';
  const expiresAt =
    typeof obj.expiresAt === 'string' || typeof obj.expiresAt === 'number'
      ? obj.expiresAt
      : null;

  if (status >= 200 && status < 300 && obj.ok === true && sessionToken) {
    return {
      ok: true,
      status,
      sessionToken,
      expiresAt,
    };
  }

  const exactError = typeof obj.error === 'string' && obj.error.trim() ? obj.error.trim() : '';
  if (status === 401 || status === 403) {
    return {
      ok: false,
      status,
      reason: 'unauthorized',
      error: exactError || 'El token de acceso no es válido, ya fue usado o expiró.',
    };
  }

  return {
    ok: false,
    status,
    reason: 'upstream_error',
    error: exactError || `JD Artwork respondió con estado ${status} al validar el token.`,
  };
}

export function parseVerifyAccessTokenResponse(
  status: number,
  payload: unknown
): ParsedVerifyAccessTokenResult {
  const obj = (payload && typeof payload === 'object' ? payload : {}) as Record<string, any>;
  const exactError = typeof obj.error === 'string' && obj.error.trim() ? obj.error.trim() : '';
  const expiresAt =
    typeof obj.expiresAt === 'string' || typeof obj.expiresAt === 'number'
      ? obj.expiresAt
      : null;

  if (status === 401 || status === 403) {
    return {
      valid: false,
      status,
      unauthorized: true,
      error: exactError || 'Tu sesión de acceso expiró. Ingresa un nuevo código JD-XXXX-XXXX.',
    };
  }

  if (status >= 200 && status < 300 && payload && typeof payload === 'object') {
    if (obj.valid === true) {
      return {
        valid: true,
        status,
        unauthorized: false,
        expiresAt,
      };
    }
    if (obj.valid === false) {
      return {
        valid: false,
        status,
        unauthorized: true,
        error: exactError || 'Tu sesión ya no es válida. Ingresa un nuevo código JD-XXXX-XXXX.',
      };
    }
  }

  return {
    valid: false,
    status,
    unauthorized: false,
    error: exactError || `No se pudo verificar la sesión (HTTP ${status}).`,
  };
}

export function canAccessArtworkMaterial(
  item: Pick<JdArtworkMaterialItem, 'requiresToken' | 'creatorOnly'>,
  status: Pick<ArtworkSessionTokenStatus, 'creatorSessionActive' | 'tokenActive'>
): boolean {
  if (item.creatorOnly) {
    return status.creatorSessionActive;
  }
  if (item.requiresToken) {
    return status.creatorSessionActive || status.tokenActive;
  }
  return true;
}

export function convertArtworkMaterialToStudioMaterial(
  item: JdArtworkMaterialItem,
  resolvedDataUrl: string,
  nowMs: number = Date.now()
): MaterialItem {
  return {
    id: `jdaw-${item.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64)}`,
    name: `${item.title} · JD Artwork`.slice(0, 80),
    category: item.studioCategory,
    dataUrl: resolvedDataUrl,
    width: item.width,
    height: item.height,
    createdAt: nowMs,
  };
}

export function buildJdArtworkPromptForGeminiHelium(jdStudioOriginPlaceholder = 'https://tu-jd-studio.onrender.com'): string {
  return `Implementa en este proyecto (JD Artwork) una API REST pública lista para que JD Studio Animation Pro consuma la "Página de materiales" en su carrusel de inicio.

REQUISITOS DE LA API DE JD ARTWORK:

1. CORS OBLIGATORIO en todas las rutas /api/*:
- Access-Control-Allow-Origin: * (o reflejar el Origin permitido, incluyendo ${jdStudioOriginPlaceholder})
- Access-Control-Allow-Methods: GET, OPTIONS
- Access-Control-Allow-Headers: Content-Type, Authorization, X-JD-Creator-Token, X-Firebase-Id-Token, X-JD-Creator-Session, X-JD-Creator-Verified, X-JD-Source-App
- Responder HTTP 204 a solicitudes OPTIONS.
- Además asegúrate de que las imágenes/thumbnails servidas desde JD Artwork tengan CORS abierto (Access-Control-Allow-Origin: *) para que JD Studio pueda importarlas al lienzo sin errores de canvas.

2. ENDPOINT DE ESTADO: GET /api/health
Debe responder HTTP 200 con JSON:
{
  "ok": true,
  "service": "jd-artwork-materials-api",
  "version": "1.0.0",
  "totalMaterials": 24
}

3. ENDPOINT PRINCIPAL DE MATERIALES: GET /api/materials
Debe aceptar los query params opcionales:
- category (string, ej: "Todos", "Bocas", "Ojos", "Caras", "Cuerpos", "Fondos", "Props", "Otros")
- q (búsqueda por texto en title, tags, author o description)
- page (número de página, default 1)
- limit (elementos por página, default 24, máx 60)

Y leer opcionalmente los encabezados enviados por JD Studio:
- Authorization: Bearer <token> (o X-JD-Creator-Token)
- X-JD-Creator-Session ("active" | "none")
- X-JD-Creator-Verified ("true" | "false")

Si existe variable de entorno JD_ARTWORK_API_TOKEN en el servidor, valida el token para materiales marcados como requiresToken: true o creatorOnly: true (pero devuelve siempre los materiales públicos o un resumen verificable con ok: true).

Formato JSON exacto que debe devolver GET /api/materials:
{
  "ok": true,
  "sourceApp": "jd-artwork",
  "page": 1,
  "limit": 24,
  "total": 12,
  "hasMore": false,
  "categories": ["Bocas", "Ojos", "Caras", "Cuerpos", "Fondos", "Props", "Otros"],
  "items": [
    {
      "id": "mat_001",
      "title": "Ojos Anime Brillo Azul",
      "category": "Ojos",
      "imageUrl": "https://TU-DOMINIO-JD-ARTWORK/materials/mat_001.png",
      "thumbnailUrl": "https://TU-DOMINIO-JD-ARTWORK/materials/mat_001_thumb.png",
      "author": "Jonasdev",
      "width": 512,
      "height": 512,
      "format": "png",
      "tags": ["anime", "ojos", "rigging"],
      "description": "Par de ojos vectoriales con transparencia listos para rigging 2D.",
      "requiresToken": false,
      "creatorOnly": false,
      "downloadsCount": 42,
      "likesCount": 18,
      "createdAt": "2026-01-01T00:00:00.000Z",
      "updatedAt": "2026-01-01T00:00:00.000Z",
      "sourcePageUrl": "https://TU-DOMINIO-JD-ARTWORK/materiales/mat_001"
    }
  ]
}

4. ENDPOINT DE DETALLE: GET /api/materials/:id
Devuelve HTTP 200 con { "ok": true, "item": { ...misma estructura del objeto en items... } } o HTTP 404 si no existe.

5. PERSISTENCIA Y PANEL EN JD ARTWORK:
Conecta estos endpoints directamente a la base de datos/almacenamiento real de la "Página de materiales" de JD Artwork (los materiales reales creados/subidos por usuarios o por el creador, con PNG/SVG/WebP transparente cuando aplique). Agrega también una UI limpia en JD Artwork para publicar o marcar materiales en la API pública y copiar la URL base para pegarla en JD Studio.`;
}
