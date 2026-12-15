import { useEffect, useState } from 'react';
import {
  BASE_TEXT_FONTS,
  ensureStudioFontLoaded,
  getStudioFontCssFamily,
  getStudioFontLabel,
  isValidStudioTextFontId,
  StudioTextFontId,
} from './unlockableFonts';

export type UiFontChoiceId = 'default' | StudioTextFontId;

export const UI_FONT_STORAGE_KEY = 'jdstudio_ui_font_v1';
const UI_FONT_CHANGE_EVENT = 'jdstudio-ui-font-change';

export const DEFAULT_UI_FONT_CSS =
  '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';

export function isValidUiFontChoiceId(value: unknown): value is UiFontChoiceId {
  return value === 'default' || isValidStudioTextFontId(value);
}

export function resolveUiFontCssFamily(choice: UiFontChoiceId): string {
  if (choice === 'default' || choice === 'sans') {
    return DEFAULT_UI_FONT_CSS;
  }
  return getStudioFontCssFamily(choice);
}

export function getUiFontLabel(choice: UiFontChoiceId): string {
  if (choice === 'default') return 'Original (Plus Jakarta)';
  const base = BASE_TEXT_FONTS.find((f) => f.id === choice);
  if (base) return base.label;
  return getStudioFontLabel(choice);
}

export function getStoredUiFont(): UiFontChoiceId {
  if (typeof window === 'undefined') return 'default';
  try {
    const raw = window.localStorage.getItem(UI_FONT_STORAGE_KEY);
    return isValidUiFontChoiceId(raw) ? raw : 'default';
  } catch {
    return 'default';
  }
}

export function applyUiFontToDom(choice: UiFontChoiceId): void {
  if (typeof document === 'undefined') return;
  const resolved: UiFontChoiceId = isValidUiFontChoiceId(choice) ? choice : 'default';
  const root = document.documentElement;
  root.dataset.uiFont = resolved;
  root.style.setProperty('--studio-ui-font', resolveUiFontCssFamily(resolved));
  if (resolved !== 'default') {
    void ensureStudioFontLoaded(resolved, 20);
  }
}

export function setStoredUiFont(choice: UiFontChoiceId): void {
  const resolved: UiFontChoiceId = isValidUiFontChoiceId(choice) ? choice : 'default';
  applyUiFontToDom(resolved);
  if (typeof window === 'undefined') return;
  try {
    if (resolved === 'default') {
      window.localStorage.removeItem(UI_FONT_STORAGE_KEY);
    } else {
      window.localStorage.setItem(UI_FONT_STORAGE_KEY, resolved);
    }
  } catch {
    // ignore storage quota errors
  }
  window.dispatchEvent(new CustomEvent<UiFontChoiceId>(UI_FONT_CHANGE_EVENT, { detail: resolved }));
}

export function useUiFont(): [UiFontChoiceId, (next: UiFontChoiceId) => void] {
  const [uiFont, setUiFont] = useState<UiFontChoiceId>(() => {
    const initial = getStoredUiFont();
    applyUiFontToDom(initial);
    return initial;
  });

  useEffect(() => {
    applyUiFontToDom(uiFont);
    const onCustom = (ev: Event) => {
      const next = (ev as CustomEvent<UiFontChoiceId>).detail;
      if (isValidUiFontChoiceId(next)) {
        setUiFont(next);
      }
    };
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === UI_FONT_STORAGE_KEY) {
        const next = getStoredUiFont();
        applyUiFontToDom(next);
        setUiFont(next);
      }
    };
    window.addEventListener(UI_FONT_CHANGE_EVENT, onCustom);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(UI_FONT_CHANGE_EVENT, onCustom);
      window.removeEventListener('storage', onStorage);
    };
  }, [uiFont]);

  return [
    uiFont,
    (next: UiFontChoiceId) => {
      const resolved: UiFontChoiceId = isValidUiFontChoiceId(next) ? next : 'default';
      setUiFont(resolved);
      setStoredUiFont(resolved);
    },
  ];
}
