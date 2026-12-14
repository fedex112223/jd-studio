import { getCreatorThemeMeta, isUnlockableThemeId, UnlockableThemeId } from './uiGlassTheme';
import { getUnlockableFontMeta, isUnlockableFontId, UnlockableFontId } from './unlockableFonts';

export type TokenRewardKind = 'theme' | 'font';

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

export function resolveTokenTarget(data: {
  rewardKind?: unknown;
  themeId?: unknown;
  fontId?: unknown;
} | null | undefined):
  | { rewardKind: 'theme'; themeId: UnlockableThemeId }
  | { rewardKind: 'font'; fontId: UnlockableFontId }
  | null {
  if (!data || typeof data !== 'object') return null;
  if (data.rewardKind === 'font') {
    return isUnlockableFontId(data.fontId)
      ? { rewardKind: 'font', fontId: data.fontId }
      : null;
  }
  if (!data.rewardKind || data.rewardKind === 'theme') {
    return isUnlockableThemeId(data.themeId)
      ? { rewardKind: 'theme', themeId: data.themeId }
      : null;
  }
  return null;
}

export function formatTokenRewardSummary(token: {
  rewardKind: TokenRewardKind;
  themeId?: UnlockableThemeId;
  fontId?: UnlockableFontId;
}): string {
  if (token.rewardKind === 'font' && token.fontId) {
    const fontMeta = getUnlockableFontMeta(token.fontId);
    return fontMeta ? `Fuente: ${fontMeta.label}` : `Fuente: ${token.fontId}`;
  }
  if (token.themeId) {
    const themeMeta = getCreatorThemeMeta(token.themeId);
    return themeMeta ? `Tema: ${themeMeta.label}` : `Tema: ${token.themeId}`;
  }
  return 'Recompensa';
}
