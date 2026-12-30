import { User } from 'firebase/auth';
import { apiUrl } from './apiBase';
import { loadMaterialsFromDevice, saveMaterialsToDevice } from './deviceStorage';
import {
  convertArtworkMaterialToStudioMaterial,
  DEFAULT_JD_ARTWORK_BASE_URL,
  JdArtworkMaterialItem,
  JdArtworkMaterialsResponse,
  normalizeJdArtworkApiBaseUrl,
  parseJdArtworkMaterialsPayload,
  parseRedeemAccessTokenResponse,
  parseVerifyAccessTokenResponse,
  ParsedVerifyAccessTokenResult,
  resolveEffectiveJdArtworkBaseUrl,
} from './jdArtworkPure';
import { isValidTokenCode, normalizeTokenCode } from './tokenRewardPure';
import { MaterialItem } from '../types/animation';

const CLIENT_CONFIG_STORAGE_KEY = 'jdstudio_jd_artwork_client_cfg_v1';
const SESSION_STORAGE_KEY = 'jdstudio_jd_artwork_session_v1';

export interface JdArtworkClientConfig {
  endpointOverride: string;
  manualTokenCode: string;
  manualTokenActive: boolean;
  sessionToken: string;
  expiresAt: string | number | null;
  apiTokenOverride: string;
}

export interface JdArtworkServerStatus {
  configured: boolean;
  apiUrl: string;
  source: 'runtime' | 'env' | 'default' | 'none';
  hasApiToken: boolean;
  updatedAt: number | null;
  creatorSession: {
    active: boolean;
    verified: boolean;
    uid: string | null;
    emailMasked: string | null;
  };
}

function persistSessionMirrors(sessionToken: string, expiresAt: string | number | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (sessionToken) {
      window.localStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({ sessionToken, expiresAt: expiresAt ?? null })
      );
    } else {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

export function loadJdArtworkClientConfig(): JdArtworkClientConfig {
  const empty: JdArtworkClientConfig = {
    endpointOverride: '',
    manualTokenCode: '',
    manualTokenActive: false,
    sessionToken: '',
    expiresAt: null,
    apiTokenOverride: '',
  };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(CLIENT_CONFIG_STORAGE_KEY);
    const sessionRaw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const parsedSession = sessionRaw ? JSON.parse(sessionRaw) : {};
    const urlCheck = normalizeJdArtworkApiBaseUrl(String(parsed?.endpointOverride || ''));
    const sessionToken = String(
      parsed?.sessionToken || parsedSession?.sessionToken || ''
    ).trim();
    const expiresAt =
      parsed?.expiresAt ?? parsedSession?.expiresAt ?? null;
    return {
      endpointOverride: urlCheck.valid ? urlCheck.normalized : '',
      manualTokenCode: normalizeTokenCode(String(parsed?.manualTokenCode || '')),
      manualTokenActive: Boolean(parsed?.manualTokenActive || sessionToken),
      sessionToken,
      expiresAt:
        typeof expiresAt === 'string' || typeof expiresAt === 'number' ? expiresAt : null,
      apiTokenOverride: String(parsed?.apiTokenOverride || '').trim().slice(0, 256),
    };
  } catch {
    return empty;
  }
}

export function saveJdArtworkClientConfig(
  partial: Partial<JdArtworkClientConfig>
): JdArtworkClientConfig {
  const current = loadJdArtworkClientConfig();
  const nextEndpointRaw =
    partial.endpointOverride !== undefined ? partial.endpointOverride : current.endpointOverride;
  const urlCheck = normalizeJdArtworkApiBaseUrl(nextEndpointRaw);
  if (!urlCheck.valid) {
    throw new Error(urlCheck.error || 'URL inválida para JD Artwork.');
  }

  const nextSessionToken =
    partial.sessionToken !== undefined
      ? String(partial.sessionToken || '').trim()
      : current.sessionToken;
  const nextExpiresAt =
    partial.expiresAt !== undefined ? partial.expiresAt ?? null : current.expiresAt;

  const next: JdArtworkClientConfig = {
    endpointOverride: urlCheck.normalized,
    manualTokenCode:
      partial.manualTokenCode !== undefined
        ? normalizeTokenCode(partial.manualTokenCode)
        : current.manualTokenCode,
    manualTokenActive:
      partial.manualTokenActive !== undefined
        ? partial.manualTokenActive
        : current.manualTokenActive,
    sessionToken: nextSessionToken,
    expiresAt: nextExpiresAt,
    apiTokenOverride:
      partial.apiTokenOverride !== undefined
        ? partial.apiTokenOverride.trim().slice(0, 256)
        : current.apiTokenOverride,
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CLIENT_CONFIG_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    persistSessionMirrors(next.sessionToken, next.expiresAt);
  }
  return next;
}

export function clearJdArtworkStoredSession(): JdArtworkClientConfig {
  return saveJdArtworkClientConfig({
    manualTokenCode: '',
    manualTokenActive: false,
    sessionToken: '',
    expiresAt: null,
  });
}

async function buildFirebaseAuthHeaders(user: User | null | undefined): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};
  if (!user) return headers;
  try {
    const idToken = await user.getIdToken();
    if (idToken) {
      headers['X-Firebase-Id-Token'] = idToken;
    }
  } catch {
    // ignore transient token failures
  }
  return headers;
}

export async function fetchJdArtworkStatus(
  user: User | null | undefined
): Promise<JdArtworkServerStatus> {
  const authHeaders = await buildFirebaseAuthHeaders(user);
  const res = await fetch(apiUrl('/api/jd-artwork/status'), {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      ...authHeaders,
    },
  });
  if (!res.ok) {
    throw new Error('No se pudo verificar el estado de la API de JD Artwork.');
  }
  return (await res.json()) as JdArtworkServerStatus;
}

export async function saveJdArtworkServerConfig(
  user: User | null | undefined,
  input: {
    apiUrl: string;
    apiToken?: string;
    clearApiToken?: boolean;
  }
): Promise<{
  ok: boolean;
  configured: boolean;
  apiUrl: string;
  hasApiToken: boolean;
  updatedAt: number;
}> {
  const urlCheck = normalizeJdArtworkApiBaseUrl(input.apiUrl);
  if (!urlCheck.valid) {
    throw new Error(urlCheck.error || 'URL inválida.');
  }
  const authHeaders = await buildFirebaseAuthHeaders(user);
  const res = await fetch(apiUrl('/api/jd-artwork/config'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
    },
    body: JSON.stringify({
      apiUrl: urlCheck.normalized,
      apiToken: input.apiToken,
      clearApiToken: input.clearApiToken,
    }),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload?.error || 'No se pudo guardar la configuración en el servidor.');
  }
  return payload;
}

export async function testJdArtworkHealth(
  endpointOverride?: string,
  user?: User | null
): Promise<{
  ok: boolean;
  configured: boolean;
  reachable: boolean;
  status?: number;
  error?: string;
  message?: string;
  upstream?: any;
}> {
  const qs = endpointOverride ? `?endpoint=${encodeURIComponent(endpointOverride.trim())}` : '';
  const authHeaders = await buildFirebaseAuthHeaders(user);
  const res = await fetch(apiUrl(`/api/jd-artwork/health${qs}`), {
    method: 'GET',
    headers: { Accept: 'application/json', ...authHeaders },
  });
  const payload = await res.json().catch(() => ({}));
  return {
    ok: Boolean(payload?.ok),
    configured: Boolean(payload?.configured),
    reachable: Boolean(payload?.reachable),
    status: payload?.status,
    error: payload?.error,
    message: payload?.message,
    upstream: payload?.upstream,
  };
}

export async function redeemJdArtworkAccessToken(
  rawCode: string,
  firebaseUser?: User | null,
  endpointOverride?: string
): Promise<{
  ok: boolean;
  code: string;
  sessionToken?: string;
  expiresAt?: string | number | null;
  message: string;
}> {
  const code = normalizeTokenCode(rawCode);
  if (!isValidTokenCode(code)) {
    return {
      ok: false,
      code,
      message: 'Ingresa un token válido (por ejemplo: JD-XXXX-XXXX).',
    };
  }

  const authHeaders = await buildFirebaseAuthHeaders(firebaseUser);
  const directBase = resolveEffectiveJdArtworkBaseUrl(endpointOverride);

  const tryDirectRedeem = async (): Promise<{
    ok: boolean;
    code: string;
    sessionToken?: string;
    expiresAt?: string | number | null;
    message: string;
  }> => {
    const directResp = await fetch(`${directBase}/api/access-tokens/redeem`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-JD-Source-App': 'jd-studio',
      },
      body: JSON.stringify({
        token: code,
        sourceApp: 'jd-studio',
      }),
    });
    const directPayload = await directResp.json().catch(() => null);
    const parsed = parseRedeemAccessTokenResponse(directResp.status, directPayload);
    if (parsed.ok && parsed.sessionToken) {
      return {
        ok: true,
        code,
        sessionToken: parsed.sessionToken,
        expiresAt: parsed.expiresAt ?? null,
        message: `Token "${code}" validado. Acceso desbloqueado en JD Studio.`,
      };
    }
    return {
      ok: false,
      code,
      message:
        parsed.error || 'No se pudo validar el token de acceso en JD Artwork.',
    };
  };

  try {
    const res = await fetch(apiUrl('/api/jd-artwork/access-tokens/redeem'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-JD-Source-App': 'jd-studio',
        ...authHeaders,
      },
      body: JSON.stringify({
        token: code,
        sourceApp: 'jd-studio',
        ...(endpointOverride?.trim() ? { endpoint: endpointOverride.trim() } : {}),
      }),
    });
    const payload = await res.json().catch(() => null);
    if (res.status === 502 && payload?.reason === 'upstream_unreachable') {
      try {
        return await tryDirectRedeem();
      } catch {
        return {
          ok: false,
          code,
          message:
            payload?.error || 'No se pudo conectar con JD Artwork para validar el token.',
        };
      }
    }

    const parsed = parseRedeemAccessTokenResponse(res.status, payload);
    if (parsed.ok && parsed.sessionToken) {
      return {
        ok: true,
        code,
        sessionToken: parsed.sessionToken,
        expiresAt: parsed.expiresAt ?? null,
        message: `Token "${code}" validado. Acceso desbloqueado en JD Studio.`,
      };
    }

    return {
      ok: false,
      code,
      message:
        parsed.error || 'No se pudo validar el token de acceso en JD Artwork.',
    };
  } catch {
    try {
      return await tryDirectRedeem();
    } catch {
      return {
        ok: false,
        code,
        message: 'No se pudo conectar con JD Artwork. Intenta de nuevo en unos segundos.',
      };
    }
  }
}

export async function verifyJdArtworkSessionToken(
  sessionToken: string,
  firebaseUser?: User | null,
  endpointOverride?: string
): Promise<ParsedVerifyAccessTokenResult> {
  const cleanSession = String(sessionToken || '').trim();
  if (!cleanSession) {
    return {
      valid: false,
      status: 401,
      unauthorized: true,
      error: 'Ingresa un nuevo código JD-XXXX-XXXX.',
    };
  }

  const authHeaders = await buildFirebaseAuthHeaders(firebaseUser);
  const directBase = resolveEffectiveJdArtworkBaseUrl(endpointOverride);

  const tryDirectVerify = async (): Promise<ParsedVerifyAccessTokenResult> => {
    const directResp = await fetch(`${directBase}/api/access-tokens/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-JD-Source-App': 'jd-studio',
      },
      body: JSON.stringify({ token: cleanSession }),
    });
    const directPayload = await directResp.json().catch(() => null);
    return parseVerifyAccessTokenResponse(directResp.status, directPayload);
  };

  try {
    const res = await fetch(apiUrl('/api/jd-artwork/access-tokens/verify'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-JD-Source-App': 'jd-studio',
        ...authHeaders,
      },
      body: JSON.stringify({
        token: cleanSession,
        ...(endpointOverride?.trim() ? { endpoint: endpointOverride.trim() } : {}),
      }),
    });
    const payload = await res.json().catch(() => null);
    if (res.status === 502) {
      try {
        return await tryDirectVerify();
      } catch {
        return {
          valid: false,
          status: 502,
          unauthorized: false,
          error: payload?.error || 'No se pudo verificar la sesión con JD Artwork.',
        };
      }
    }
    return parseVerifyAccessTokenResponse(res.status, payload);
  } catch {
    try {
      return await tryDirectVerify();
    } catch {
      return {
        valid: false,
        status: 0,
        unauthorized: false,
        error: 'No se pudo conectar para verificar la sesión.',
      };
    }
  }
}

export async function fetchJdArtworkMaterials(params: {
  firebaseUser: User | null | undefined;
  category?: string;
  q?: string;
  page?: number;
  limit?: number;
  endpointOverride?: string;
  creatorToken?: string;
}): Promise<JdArtworkMaterialsResponse> {
  const query = new URLSearchParams();
  if (params.category && params.category !== 'Todos') {
    query.set('category', params.category);
  }
  if (params.q && params.q.trim()) {
    query.set('q', params.q.trim());
  }
  query.set('page', String(params.page || 1));
  query.set('limit', String(params.limit || 24));
  if (params.endpointOverride && params.endpointOverride.trim()) {
    query.set('endpoint', params.endpointOverride.trim());
  }

  const authHeaders = await buildFirebaseAuthHeaders(params.firebaseUser);
  const token = (params.creatorToken || '').trim();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...authHeaders,
  };
  if (token) {
    headers['X-JD-Creator-Token'] = token;
    headers['Authorization'] = `Bearer ${token}`;
  }

  const directBase = resolveEffectiveJdArtworkBaseUrl(params.endpointOverride) || DEFAULT_JD_ARTWORK_BASE_URL;
  const fetchDirectMaterials = async (): Promise<JdArtworkMaterialsResponse> => {
    const directUrl = new URL(`${directBase}/api/materials`);
    if (params.category && params.category !== 'Todos') {
      directUrl.searchParams.set('category', params.category);
    }
    if (params.q && params.q.trim()) {
      directUrl.searchParams.set('q', params.q.trim());
    }
    directUrl.searchParams.set('page', String(params.page || 1));
    directUrl.searchParams.set('limit', String(params.limit || 24));

    const directResp = await fetch(directUrl.toString(), {
      method: 'GET',
      headers: token
        ? {
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
            'X-JD-Creator-Token': token,
          }
        : { Accept: 'application/json' },
    });
    const rawJson = await directResp.json().catch(() => null);
    if (!directResp.ok || !rawJson) {
      return {
        ok: false,
        configured: true,
        reason:
          directResp.status === 401 || directResp.status === 403
            ? 'unauthorized'
            : 'upstream_error',
        error:
          (rawJson && typeof (rawJson as any).error === 'string' && (rawJson as any).error) ||
          `JD Artwork respondió con estado ${directResp.status}.`,
        upstreamStatus: directResp.status,
        sourceApp: 'jd-artwork',
        page: params.page || 1,
        limit: params.limit || 24,
        total: 0,
        hasMore: false,
        categories: [],
        items: [],
        checkedAt: Date.now(),
      };
    }
    return {
      ok: true,
      configured: true,
      ...parseJdArtworkMaterialsPayload(rawJson, directBase),
      upstreamStatus: directResp.status,
      checkedAt: Date.now(),
    };
  };

  const url = apiUrl(`/api/jd-artwork/materials?${query.toString()}`);
  try {
    const res = await fetch(url, { method: 'GET', headers });
    const data = (await res.json()) as JdArtworkMaterialsResponse;
    if (!data.ok && data.reason === 'upstream_unreachable') {
      try {
        return await fetchDirectMaterials();
      } catch {
        return data;
      }
    }
    return data;
  } catch {
    try {
      return await fetchDirectMaterials();
    } catch {
      return {
        ok: false,
        configured: true,
        reason: 'upstream_unreachable',
        error: 'No se pudo conectar con el servidor de JD Artwork.',
        sourceApp: 'jd-artwork',
        page: params.page || 1,
        limit: params.limit || 24,
        total: 0,
        hasMore: false,
        categories: [],
        items: [],
        checkedAt: Date.now(),
      };
    }
  }
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:')) {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo convertir la imagen del material.'));
      }
    };
    reader.onerror = () => reject(new Error('Error leyendo archivo de imagen.'));
    reader.readAsDataURL(blob);
  });
}

async function measureImageNaturalSize(
  dataUrl: string
): Promise<{ width: number; height: number } | null> {
  if (typeof Image === 'undefined' || !dataUrl) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const width = Math.round(img.naturalWidth || img.width || 0);
      const height = Math.round(img.naturalHeight || img.height || 0);
      if (width > 0 && height > 0) {
        resolve({ width, height });
      } else {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

export async function importJdArtworkMaterialToStudio(
  item: JdArtworkMaterialItem,
  endpointOverride?: string,
  accessToken?: string
): Promise<{ material: MaterialItem; alreadyExisted: boolean }> {
  let resolvedDataUrl = item.imageUrl;

  if (!resolvedDataUrl.startsWith('data:image/')) {
    const proxyParams = new URLSearchParams({ url: item.imageUrl });
    if (endpointOverride && endpointOverride.trim()) {
      proxyParams.set('endpoint', endpointOverride.trim());
    }
    const token = String(accessToken || '').trim();
    const assetHeaders: Record<string, string> = {};
    if (token) {
      assetHeaders['X-JD-Creator-Token'] = token;
      assetHeaders['Authorization'] = `Bearer ${token}`;
    }

    let blob: Blob | null = null;
    try {
      const proxyResp = await fetch(
        apiUrl(`/api/jd-artwork/asset-proxy?${proxyParams.toString()}`),
        { headers: assetHeaders }
      );
      if (proxyResp.ok) {
        blob = await proxyResp.blob();
      }
    } catch {
      // fallback to direct CORS fetch
    }

    if (!blob) {
      const directResp = await fetch(item.imageUrl, { headers: assetHeaders });
      if (!directResp.ok) {
        throw new Error('No se pudo descargar la imagen del material desde JD Artwork.');
      }
      blob = await directResp.blob();
    }
    resolvedDataUrl = await blobToDataUrl(blob);
  }

  const naturalSize = await measureImageNaturalSize(resolvedDataUrl);
  const sizedItem: JdArtworkMaterialItem = naturalSize
    ? { ...item, width: naturalSize.width, height: naturalSize.height }
    : item;

  const studioMaterial = convertArtworkMaterialToStudioMaterial(sizedItem, resolvedDataUrl);
  const current = (await loadMaterialsFromDevice()) || [];
  const existingIdx = current.findIndex((m) => m.id === studioMaterial.id);
  const nextList =
    existingIdx >= 0
      ? current.map((m, idx) => (idx === existingIdx ? studioMaterial : m))
      : [studioMaterial, ...current];

  await saveMaterialsToDevice(nextList);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('jdstudio-materials-updated', { detail: { materialId: studioMaterial.id } })
    );
  }

  return {
    material: studioMaterial,
    alreadyExisted: existingIdx >= 0,
  };
}
