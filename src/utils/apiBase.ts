import { Capacitor } from '@capacitor/core';

const API_BASE_STORAGE_KEY = 'jdstudio_native_api_base_v1';

export function isValidHttpBaseUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true; // empty resets to default relative /api
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getApiBaseUrl(): string {
  try {
    const saved = localStorage.getItem(API_BASE_STORAGE_KEY)?.trim() || '';
    if (saved && isValidHttpBaseUrl(saved)) {
      return saved.replace(/\/+$/, '');
    }
  } catch {
    // ignore storage errors
  }
  const envBase =
    (typeof import.meta !== 'undefined' &&
      (import.meta as any).env?.VITE_API_BASE_URL) ||
    '';
  if (typeof envBase === 'string' && envBase.trim() && isValidHttpBaseUrl(envBase)) {
    return envBase.trim().replace(/\/+$/, '');
  }
  return '';
}

export function setApiBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!isValidHttpBaseUrl(trimmed)) {
    throw new Error('La URL del servidor debe comenzar con https:// o http://');
  }
  try {
    if (!trimmed) {
      localStorage.removeItem(API_BASE_STORAGE_KEY);
    } else {
      localStorage.setItem(API_BASE_STORAGE_KEY, trimmed);
    }
  } catch {
    // ignore
  }
  return trimmed;
}

export function isNativeAppRuntime(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function getNativePlatformName(): string {
  try {
    return Capacitor.getPlatform();
  } catch {
    return 'web';
  }
}

export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = getApiBaseUrl();
  if (base) {
    return `${base}${normalizedPath}`;
  }
  return normalizedPath;
}
