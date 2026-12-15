import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crown,
  Dices,
  Eye,
  Film,
  Gamepad2,
  KeyRound,
  Plus,
  Power,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  Sparkles,
  Tag,
  Trash2,
  Tv,
  Type,
  X,
} from 'lucide-react';
import {
  FIREBASE_DATABASE_ID,
  FIREBASE_PROJECT_ID,
  useFirebaseAuthState,
} from '../utils/firebaseClient';
import {
  CREATOR_TOP_THEMES,
  DEFAULT_UI_GLASS_BLUR,
  DEFAULT_UI_GLASS_COLOR,
  getCreatorThemeMeta,
  getGlassModePreviewStyle,
  UiGlassMode,
  UnlockableThemeId,
  useUiGlassMode,
} from '../utils/uiGlassTheme';
import { UiFontChoiceId, useUiFont } from '../utils/uiFont';
import {
  CREATOR_UNLOCKABLE_FONTS,
  ensureStudioFontLoaded,
  getStudioFontCssFamily,
  getUnlockableFontMeta,
  UNLOCKABLE_FONT_CATEGORIES,
  UnlockableFontCategory,
  UnlockableFontId,
} from '../utils/unlockableFonts';
import {
  createCreatorThemeToken,
  deleteCreatorThemeToken,
  formatTokenRewardSummary,
  isCreatorUser,
  isPermissionDeniedError,
  normalizeTokenCode,
  subscribeCreatorThemeTokens,
  ThemeTokenRecord,
  TokenRewardKind,
  updateCreatorThemeToken,
} from '../utils/themeTokens';
import { CustomThemeImageControl } from './CustomThemeImageControl';
import { CreatorInviteEditorModal } from './CreatorInviteEditorModal';

function formatCreatorTokenError(err: unknown, fallback: string): { text: string; permissionDenied: boolean } {
  const raw = err instanceof Error ? err.message : String(err || '');
  const denied = isPermissionDeniedError(err);
  if (denied) {
    let opDetail = '';
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.operationType && parsed?.path) {
        opDetail = ` (${parsed.operationType} en ${parsed.path})`;
      }
    } catch {
      // plain string error
    }
    return {
      permissionDenied: true,
      text: `Permiso denegado en Firestore${opDetail}. Publica firestore.rules en el proyecto "${FIREBASE_PROJECT_ID}", base de datos "${FIREBASE_DATABASE_ID}".`,
    };
  }
  return {
    permissionDenied: false,
    text: raw || fallback,
  };
}

interface TokenRowEditorProps {
  token: ThemeTokenRecord;
  busy: boolean;
  onSave: (
    token: ThemeTokenRecord,
    patch: {
      code: string;
      rewardKind: TokenRewardKind;
      themeId?: UnlockableThemeId;
      fontId?: UnlockableFontId;
      active: boolean;
      label: string;
    }
  ) => Promise<void>;
  onToggleActive: (token: ThemeTokenRecord) => Promise<void>;
  onDelete: (token: ThemeTokenRecord) => Promise<void>;
}

const TokenRowEditor: React.FC<TokenRowEditorProps> = ({
  token,
  busy,
  onSave,
  onToggleActive,
  onDelete,
}) => {
  const [codeDraft, setCodeDraft] = useState(token.code);
  const [rewardKindDraft, setRewardKindDraft] = useState<TokenRewardKind>(token.rewardKind);
  const [themeDraft, setThemeDraft] = useState<UnlockableThemeId>(token.themeId || 'zelda-hyrule');
  const [fontDraft, setFontDraft] = useState<UnlockableFontId>(token.fontId || 'bangers');
  const [labelDraft, setLabelDraft] = useState(token.label);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCodeDraft(token.code);
    setRewardKindDraft(token.rewardKind);
    setThemeDraft(token.themeId || 'zelda-hyrule');
    setFontDraft(token.fontId || 'bangers');
    setLabelDraft(token.label);
  }, [token.id, token.code, token.rewardKind, token.themeId, token.fontId, token.label]);

  useEffect(() => {
    if (rewardKindDraft === 'font') {
      void ensureStudioFontLoaded(fontDraft);
    }
  }, [rewardKindDraft, fontDraft]);

  const normalizedDraft = normalizeTokenCode(codeDraft);
  const targetChanged =
    rewardKindDraft !== token.rewardKind ||
    (rewardKindDraft === 'theme' ? themeDraft !== token.themeId : fontDraft !== token.fontId);
  const dirty =
    normalizedDraft !== token.code ||
    targetChanged ||
    labelDraft.trim() !== token.label.trim();

  const themeMeta = getCreatorThemeMeta(themeDraft);
  const fontMeta = getUnlockableFontMeta(fontDraft);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(token.code);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className={`rounded-xl border p-2.5 space-y-2 transition-colors ${
        token.active
          ? 'bg-neutral-950/90 border-emerald-500/35'
          : 'bg-neutral-950/60 border-rose-500/30 opacity-85'
      }`}
    >
      <div className="flex items-center justify-between gap-1.5 flex-wrap">
        <div className="flex items-center gap-1">
          <span
            className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide border ${
              token.active
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
            }`}
          >
            {token.active ? 'Activo' : 'De baja'}
          </span>
          <span
            className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold uppercase border ${
              rewardKindDraft === 'font'
                ? 'bg-violet-500/15 border-violet-400/40 text-violet-200'
                : 'bg-sky-500/15 border-sky-400/40 text-sky-200'
            }`}
          >
            {rewardKindDraft === 'font' ? 'Fuente' : 'Tema'}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleCopy}
            className="px-2 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[10px] font-semibold flex items-center gap-1"
            title="Copiar código del token"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'Copiado' : 'Copiar'}</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => void onToggleActive(token)}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 border transition-colors disabled:opacity-50 ${
              token.active
                ? 'bg-rose-500/15 hover:bg-rose-500/30 border-rose-500/40 text-rose-200'
                : 'bg-emerald-500/15 hover:bg-emerald-500/30 border-emerald-500/40 text-emerald-200'
            }`}
            title={token.active ? 'Dar de baja este token' : 'Activar este token'}
          >
            <Power className="w-3 h-3" />
            <span>{token.active ? 'Dar de baja' : 'Activar'}</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => void onDelete(token)}
            className="p-1.5 rounded-lg bg-neutral-800 hover:bg-rose-500/25 text-neutral-400 hover:text-rose-200 disabled:opacity-50"
            title="Eliminar token permanentemente"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Editable token code input */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={codeDraft}
            onChange={(e) => setCodeDraft(e.target.value.toUpperCase())}
            placeholder="CODIGO_TOKEN"
            maxLength={40}
            className="flex-1 min-w-0 bg-neutral-900 border border-neutral-700 focus:border-amber-400 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold tracking-wider text-white outline-none"
          />
          {dirty && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void onSave(token, {
                  code: normalizedDraft,
                  rewardKind: rewardKindDraft,
                  themeId: rewardKindDraft === 'theme' ? themeDraft : undefined,
                  fontId: rewardKindDraft === 'font' ? fontDraft : undefined,
                  active: token.active,
                  label: labelDraft,
                })
              }
              className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-neutral-950 text-[11px] font-bold flex items-center gap-1 shrink-0 disabled:opacity-50"
              title="Guardar cambios en este token"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Guardar</span>
            </button>
          )}
        </div>

        {/* Reward Kind Toggle + Assigned Reward Selector */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setRewardKindDraft('theme')}
            className={`flex-1 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
              rewardKindDraft === 'theme'
                ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200'
            }`}
          >
            Tema ({CREATOR_TOP_THEMES.length})
          </button>
          <button
            type="button"
            onClick={() => setRewardKindDraft('font')}
            className={`flex-1 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
              rewardKindDraft === 'font'
                ? 'bg-violet-500/20 border-violet-400/50 text-violet-200'
                : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200'
            }`}
          >
            Fuente ({CREATOR_UNLOCKABLE_FONTS.length})
          </button>
        </div>

        {rewardKindDraft === 'theme' ? (
          <div className="flex items-center gap-1.5">
            {themeMeta && (
              <span
                className="w-4 h-4 rounded border shrink-0"
                style={getGlassModePreviewStyle(themeMeta.id, DEFAULT_UI_GLASS_COLOR, DEFAULT_UI_GLASS_BLUR)}
              />
            )}
            <select
              value={themeDraft}
              onChange={(e) => setThemeDraft(e.target.value as UnlockableThemeId)}
              className="flex-1 min-w-0 bg-neutral-900 border border-neutral-800 focus:border-amber-400 rounded-lg px-2 py-1.5 text-[11px] text-neutral-100 outline-none"
            >
              {CREATOR_TOP_THEMES.map((theme) => (
                <option key={theme.id} value={theme.id}>
                  {theme.label} · {theme.franchise}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="space-y-1">
            <select
              value={fontDraft}
              onChange={(e) => setFontDraft(e.target.value as UnlockableFontId)}
              className="w-full bg-neutral-900 border border-neutral-800 focus:border-violet-400 rounded-lg px-2 py-1.5 text-[11px] text-neutral-100 outline-none"
            >
              {UNLOCKABLE_FONT_CATEGORIES.map((cat) => (
                <optgroup key={cat} label={cat}>
                  {CREATOR_UNLOCKABLE_FONTS.filter((f) => f.category === cat).map((font) => (
                    <option key={font.id} value={font.id}>
                      {font.label} ({font.category})
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            {fontMeta && (
              <div className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-black/40 border border-white/10">
                <span className="text-[10px] text-neutral-400 truncate">{fontMeta.category}</span>
                <span
                  className="text-xs text-white truncate"
                  style={{ fontFamily: getStudioFontCssFamily(fontMeta.id) }}
                >
                  {fontMeta.sampleText}
                </span>
              </div>
            )}
          </div>
        )}

        <input
          type="text"
          value={labelDraft}
          onChange={(e) => setLabelDraft(e.target.value)}
          placeholder="Nota opcional (ej. Sorteo Discord)"
          maxLength={80}
          className="w-full bg-neutral-900/70 border border-neutral-800/80 focus:border-neutral-600 rounded-lg px-2.5 py-1 text-[11px] text-neutral-300 placeholder:text-neutral-500 outline-none"
        />
      </div>
    </div>
  );
};

export const CreatorThemePanels: React.FC = () => {
  const { user, authReady } = useFirebaseAuthState();
  const isCreator = isCreatorUser(user);
  const [glassMode, setGlassMode] = useUiGlassMode();
  const [uiFont, setUiFont] = useUiFont();

  const [dockOpen, setDockOpen] = useState(false);
  const [inviteEditorOpen, setInviteEditorOpen] = useState(false);
  const previousCreatorUidRef = useRef<string | null>(null);
  const previousThemeBeforePreviewRef = useRef<UiGlassMode | null>(null);
  const previousFontBeforePreviewRef = useRef<UiFontChoiceId | null>(null);
  const codeInputRef = useRef<HTMLInputElement | null>(null);

  const [tokens, setTokens] = useState<ThemeTokenRecord[]>([]);
  const [loadingTokens, setLoadingTokens] = useState(false);
  const [busyTokenId, setBusyTokenId] = useState<string | null>(null);
  const [creatingToken, setCreatingToken] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [rulesWarning, setRulesWarning] = useState<string>('');

  // New Token Form State (Panel 1)
  const [newCode, setNewCode] = useState('HYRULE2026');
  const [newRewardKind, setNewRewardKind] = useState<TokenRewardKind>('theme');
  const [newThemeId, setNewThemeId] = useState<UnlockableThemeId>('zelda-hyrule');
  const [newFontId, setNewFontId] = useState<UnlockableFontId>('bangers');
  const [newActive, setNewActive] = useState(true);
  const [newLabel, setNewLabel] = useState('');

  // Target token selector & Panel 2 Catalog mode (Themes vs Fonts)
  const [assignTargetTokenId, setAssignTargetTokenId] = useState<string>('__new__');
  const [catalogMode, setCatalogMode] = useState<'themes' | 'fonts'>('themes');
  const [themeFilter, setThemeFilter] = useState<'all' | 'new' | 'movies' | 'series' | 'games' | 'custom'>('all');
  const [themeSearch, setThemeSearch] = useState<string>('');
  const [fontCategoryFilter, setFontCategoryFilter] = useState<'all' | UnlockableFontCategory>('all');
  const [fontSearch, setFontSearch] = useState<string>('');
  const [fontSampleDraft, setFontSampleDraft] = useState<string>('');
  const [previewFontId, setPreviewFontId] = useState<UnlockableFontId | null>(null);

  // Auto-open left-side creator panels whenever jonascapo283@gmail.com connects
  useEffect(() => {
    if (!authReady) return;
    if (isCreator && user) {
      if (previousCreatorUidRef.current !== user.uid) {
        previousCreatorUidRef.current = user.uid;
        setDockOpen(true);
      }
    } else {
      previousCreatorUidRef.current = null;
      setDockOpen(false);
      setInviteEditorOpen(false);
      setTokens([]);
    }
  }, [authReady, isCreator, user]);

  useEffect(() => {
    if (!isCreator) return;
    const onOpenInviteEditor = () => setInviteEditorOpen(true);
    window.addEventListener('jdstudio-open-invite-editor', onOpenInviteEditor);
    return () => {
      window.removeEventListener('jdstudio-open-invite-editor', onOpenInviteEditor);
    };
  }, [isCreator]);

  // Subscribe to creator tokens in Firestore
  useEffect(() => {
    if (!authReady || !isCreator || !user) return;
    setLoadingTokens(true);
    setRulesWarning('');
    const unsub = subscribeCreatorThemeTokens(
      user,
      (nextTokens) => {
        setTokens(nextTokens);
        setLoadingTokens(false);
        setRulesWarning('');
      },
      (errMsg, permissionDenied) => {
        setLoadingTokens(false);
        if (permissionDenied) {
          setRulesWarning(errMsg);
        } else {
          setFeedback({ type: 'error', text: errMsg });
        }
      }
    );
    return unsub;
  }, [authReady, isCreator, user]);

  useEffect(() => {
    if (newRewardKind === 'font') {
      void ensureStudioFontLoaded(newFontId);
    }
  }, [newRewardKind, newFontId]);

  const activeCount = useMemo(() => tokens.filter((t) => t.active).length, [tokens]);

  const filteredCatalog = useMemo(() => {
    const q = themeSearch.trim().toLowerCase();
    return CREATOR_TOP_THEMES.filter((t) => {
      if (themeFilter === 'new' && !t.isNew) return false;
      if (themeFilter === 'movies' && !t.category.includes('Película')) return false;
      if (themeFilter === 'series' && !t.category.includes('Serie')) return false;
      if (themeFilter === 'games' && !t.category.includes('Videojuego')) return false;
      if (themeFilter === 'custom' && t.id !== 'custom-image') return false;
      if (!q) return true;
      return (
        t.label.toLowerCase().includes(q) ||
        t.franchise.toLowerCase().includes(q) ||
        t.suggestedCode.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
      );
    });
  }, [themeFilter, themeSearch]);

  const filteredFontCatalog = useMemo(() => {
    const q = fontSearch.trim().toLowerCase();
    return CREATOR_UNLOCKABLE_FONTS.filter((f) => {
      if (fontCategoryFilter !== 'all' && f.category !== fontCategoryFilter) return false;
      if (!q) return true;
      return (
        f.label.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        f.suggestedCode.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q)
      );
    });
  }, [fontCategoryFilter, fontSearch]);

  useEffect(() => {
    if (catalogMode !== 'fonts') return;
    filteredFontCatalog.slice(0, 24).forEach((font) => {
      void ensureStudioFontLoaded(font.id, 20);
    });
  }, [catalogMode, filteredFontCatalog]);

  const tokenCountByTheme = useMemo(() => {
    const map: Record<string, { total: number; active: number }> = {};
    for (const t of tokens) {
      if (t.rewardKind !== 'theme' || !t.themeId) continue;
      if (!map[t.themeId]) map[t.themeId] = { total: 0, active: 0 };
      map[t.themeId].total += 1;
      if (t.active) map[t.themeId].active += 1;
    }
    return map;
  }, [tokens]);

  const tokenCountByFont = useMemo(() => {
    const map: Record<string, { total: number; active: number }> = {};
    for (const t of tokens) {
      if (t.rewardKind !== 'font' || !t.fontId) continue;
      if (!map[t.fontId]) map[t.fontId] = { total: 0, active: 0 };
      map[t.fontId].total += 1;
      if (t.active) map[t.fontId].active += 1;
    }
    return map;
  }, [tokens]);

  if (!isCreator || !user) {
    return null;
  }

  const showToast = (type: 'ok' | 'error', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 4200);
  };

  const generateRandomCodeForTheme = (themeId: UnlockableThemeId) => {
    const meta = getCreatorThemeMeta(themeId);
    const prefix = meta ? meta.suggestedCode.split('_')[0].slice(0, 8) : 'JD';
    const suffix = Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    return `${prefix}_${suffix}`;
  };

  const generateRandomCodeForFont = (fontId: UnlockableFontId) => {
    const meta = getUnlockableFontMeta(fontId);
    const prefix = meta ? meta.suggestedCode.slice(0, 12) : 'FONT_JD';
    const suffix = Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3);
    return `${prefix}_${suffix}`;
  };

  const handleCreateToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setCreatingToken(true);
    try {
      await createCreatorThemeToken(user, {
        code: newCode,
        rewardKind: newRewardKind,
        themeId: newRewardKind === 'theme' ? newThemeId : undefined,
        fontId: newRewardKind === 'font' ? newFontId : undefined,
        active: newActive,
        label: newLabel,
      });
      const rewardText =
        newRewardKind === 'font'
          ? `la fuente ${getUnlockableFontMeta(newFontId)?.label || newFontId}`
          : `el tema ${getCreatorThemeMeta(newThemeId)?.label || newThemeId}`;
      showToast(
        'ok',
        `Token "${normalizeTokenCode(newCode)}" añadido con ${rewardText}.`
      );
      setNewCode(
        newRewardKind === 'font'
          ? generateRandomCodeForFont(newFontId)
          : generateRandomCodeForTheme(newThemeId)
      );
      setNewLabel('');
    } catch (err: unknown) {
      const formatted = formatCreatorTokenError(err, 'No se pudo añadir el token.');
      if (formatted.permissionDenied) setRulesWarning(formatted.text);
      showToast('error', formatted.text);
    } finally {
      setCreatingToken(false);
    }
  };

  const handleSaveToken = async (
    token: ThemeTokenRecord,
    patch: {
      code: string;
      rewardKind: TokenRewardKind;
      themeId?: UnlockableThemeId;
      fontId?: UnlockableFontId;
      active: boolean;
      label: string;
    }
  ) => {
    setBusyTokenId(token.id);
    try {
      await updateCreatorThemeToken(user, token, patch);
      showToast('ok', `Token "${patch.code}" actualizado (${formatTokenRewardSummary(patch)}).`);
    } catch (err: unknown) {
      const formatted = formatCreatorTokenError(err, 'No se pudo actualizar el token.');
      if (formatted.permissionDenied) setRulesWarning(formatted.text);
      showToast('error', formatted.text);
    } finally {
      setBusyTokenId(null);
    }
  };

  const handleToggleTokenActive = async (token: ThemeTokenRecord) => {
    setBusyTokenId(token.id);
    try {
      await updateCreatorThemeToken(user, token, { active: !token.active });
      showToast(
        'ok',
        !token.active
          ? `Token "${token.code}" activado para reclamos.`
          : `Token "${token.code}" dado de baja.`
      );
    } catch (err: unknown) {
      const formatted = formatCreatorTokenError(err, 'No se pudo cambiar el estado del token.');
      if (formatted.permissionDenied) setRulesWarning(formatted.text);
      showToast('error', formatted.text);
    } finally {
      setBusyTokenId(null);
    }
  };

  const handleDeleteToken = async (token: ThemeTokenRecord) => {
    setBusyTokenId(token.id);
    try {
      await deleteCreatorThemeToken(user, token);
      showToast('ok', `Token "${token.code}" eliminado.`);
    } catch (err: unknown) {
      const formatted = formatCreatorTokenError(err, 'No se pudo eliminar el token.');
      if (formatted.permissionDenied) setRulesWarning(formatted.text);
      showToast('error', formatted.text);
    } finally {
      setBusyTokenId(null);
    }
  };

  const handlePreviewTheme = (themeId: UnlockableThemeId) => {
    if (!previousThemeBeforePreviewRef.current && !CREATOR_TOP_THEMES.some((t) => t.id === glassMode)) {
      previousThemeBeforePreviewRef.current = glassMode;
    }
    setGlassMode(themeId);
  };

  const handleRestorePreviousTheme = () => {
    const prev = previousThemeBeforePreviewRef.current || 'matte';
    previousThemeBeforePreviewRef.current = null;
    setGlassMode(prev);
  };

  const handleRestorePreviousFont = () => {
    const prev = previousFontBeforePreviewRef.current || 'default';
    previousFontBeforePreviewRef.current = null;
    setPreviewFontId(null);
    setUiFont(prev);
  };

  const handlePreviewFont = (fontId: UnlockableFontId) => {
    void ensureStudioFontLoaded(fontId, 28);
    if (previewFontId === fontId && uiFont === fontId) {
      handleRestorePreviousFont();
      return;
    }
    if (previousFontBeforePreviewRef.current === null) {
      previousFontBeforePreviewRef.current = uiFont;
    }
    setPreviewFontId(fontId);
    setUiFont(fontId);
  };

  const handleAddThemeToToken = async (themeId: UnlockableThemeId) => {
    const themeMeta = getCreatorThemeMeta(themeId);
    if (assignTargetTokenId !== '__new__') {
      const targetToken = tokens.find((t) => t.id === assignTargetTokenId);
      if (targetToken) {
        setBusyTokenId(targetToken.id);
        try {
          await updateCreatorThemeToken(user, targetToken, { rewardKind: 'theme', themeId });
          showToast(
            'ok',
            `Tema "${themeMeta?.label || themeId}" asignado al token "${targetToken.code}".`
          );
        } catch (err: unknown) {
          const formatted = formatCreatorTokenError(err, 'No se pudo asignar el tema al token.');
          if (formatted.permissionDenied) setRulesWarning(formatted.text);
          showToast('error', formatted.text);
        } finally {
          setBusyTokenId(null);
        }
        return;
      }
    }

    setNewRewardKind('theme');
    setNewThemeId(themeId);
    if (themeMeta) {
      const alreadyHasSuggested = tokens.some((t) => t.code === themeMeta.suggestedCode);
      setNewCode(alreadyHasSuggested ? generateRandomCodeForTheme(themeId) : themeMeta.suggestedCode);
    }
    codeInputRef.current?.focus();
    codeInputRef.current?.select();
    showToast(
      'ok',
      `Tema "${themeMeta?.label || themeId}" cargado en Nuevo Token. Ajusta el código y pulsa "Añadir Token".`
    );
  };

  const handleAddFontToToken = async (fontId: UnlockableFontId) => {
    const fontMeta = getUnlockableFontMeta(fontId);
    if (assignTargetTokenId !== '__new__') {
      const targetToken = tokens.find((t) => t.id === assignTargetTokenId);
      if (targetToken) {
        setBusyTokenId(targetToken.id);
        try {
          await updateCreatorThemeToken(user, targetToken, { rewardKind: 'font', fontId });
          showToast(
            'ok',
            `Fuente "${fontMeta?.label || fontId}" asignada al token "${targetToken.code}".`
          );
        } catch (err: unknown) {
          const formatted = formatCreatorTokenError(err, 'No se pudo asignar la fuente al token.');
          if (formatted.permissionDenied) setRulesWarning(formatted.text);
          showToast('error', formatted.text);
        } finally {
          setBusyTokenId(null);
        }
        return;
      }
    }

    setNewRewardKind('font');
    setNewFontId(fontId);
    if (fontMeta) {
      const alreadyHasSuggested = tokens.some((t) => t.code === fontMeta.suggestedCode);
      setNewCode(alreadyHasSuggested ? generateRandomCodeForFont(fontId) : fontMeta.suggestedCode);
    }
    codeInputRef.current?.focus();
    codeInputRef.current?.select();
    showToast(
      'ok',
      `Fuente "${fontMeta?.label || fontId}" cargada en Nuevo Token. Ajusta el código y pulsa "Añadir Token".`
    );
  };

  if (!dockOpen) {
    return (
      <>
        <div className="fixed left-3 top-[130px] sm:top-[136px] z-[75] flex flex-col gap-2">
          <button
            type="button"
            onClick={() => setDockOpen(true)}
            className="px-3 py-2.5 rounded-2xl frosted-matte border border-amber-400/55 text-amber-200 hover:text-white text-xs font-bold shadow-2xl flex items-center gap-2 studio-interactive"
            title={`Abrir paneles de creador (Tokens, ${CREATOR_TOP_THEMES.length} Temas y ${CREATOR_UNLOCKABLE_FONTS.length} Fuentes)`}
          >
            <Crown className="w-4 h-4 text-amber-300" />
            <span className="hidden sm:inline">Panel Creador</span>
            <span className="px-1.5 py-0.5 rounded-md bg-amber-400/20 border border-amber-300/40 text-[10px] font-mono">
              {tokens.length}
            </span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setInviteEditorOpen(true)}
            className="px-3 py-2 rounded-2xl bg-blue-600/90 hover:bg-blue-500 border border-blue-300/55 text-white text-xs font-bold shadow-2xl flex items-center gap-2 studio-interactive"
            title="Abrir Editor Exclusivo de Tarjetas de Invitación"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Tarjeta Invitación</span>
          </button>
        </div>
        <CreatorInviteEditorModal
          open={inviteEditorOpen}
          user={user}
          onClose={() => setInviteEditorOpen(false)}
        />
      </>
    );
  }

  return (
    <>
    <aside
      aria-label="Paneles de Creador JD studio"
      className="fixed left-2 sm:left-3 top-14 sm:top-16 bottom-3 z-[75] w-[min(372px,calc(100vw-16px))] flex flex-col gap-2.5 pointer-events-none"
    >
      {/* Top Creator Bar */}
      <div className="pointer-events-auto frosted-matte border border-amber-400/45 rounded-2xl px-3 py-2 flex items-center justify-between gap-2 shadow-2xl shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-amber-400/20 border border-amber-300/50 text-amber-300 flex items-center justify-center shrink-0">
            <Crown className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-white truncate">Modo Creador</div>
            <div className="text-[10px] font-mono text-amber-200/90 truncate">{user.email}</div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setInviteEditorOpen(true)}
            className="px-2.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 border border-blue-300/50 text-white text-[11px] font-bold flex items-center gap-1"
            title="Abrir Editor Exclusivo de Tarjetas de Invitación"
          >
            <Sparkles className="w-3 h-3" />
            <span>Invitación</span>
          </button>
          <button
            type="button"
            onClick={() => setDockOpen(false)}
            className="px-2 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-neutral-200 text-[11px] font-semibold flex items-center gap-1"
            title="Ocultar paneles del lado izquierdo"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Ocultar</span>
          </button>
        </div>
      </div>

      {/* Status Toast / Rules Alert */}
      {feedback && (
        <div
          className={`pointer-events-auto rounded-xl border px-3 py-2 text-[11px] font-medium flex items-center justify-between gap-2 shadow-xl shrink-0 ${
            feedback.type === 'ok'
              ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-100'
              : 'bg-rose-950/90 border-rose-500/50 text-rose-100'
          }`}
        >
          <span className="leading-snug">{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-0.5 rounded hover:bg-white/10 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {rulesWarning && (
        <div className="pointer-events-auto rounded-xl border border-amber-500/50 bg-amber-950/90 px-3 py-2 text-[11px] text-amber-100 space-y-1 shadow-xl shrink-0">
          <div className="flex items-center gap-1.5 font-bold text-amber-300">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>Reglas Firestore pendientes de publicar</span>
          </div>
          <p className="leading-snug text-amber-100/90">{rulesWarning}</p>
          <p className="text-[10px] font-mono text-amber-200/80 break-all">
            DB: {FIREBASE_PROJECT_ID} / {FIREBASE_DATABASE_ID}
          </p>
        </div>
      )}

      {/* Dual Left-Side Panels Stack */}
      <div className="pointer-events-auto flex-1 min-h-0 flex flex-col gap-2.5">
        {/* PANEL 1: Editable & Addable Claimable Tokens */}
        <section className="frosted-matte border border-white/15 rounded-2xl flex flex-col min-h-0 flex-[1.08] shadow-2xl overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <KeyRound className="w-4 h-4 text-emerald-300 shrink-0" />
              <div className="min-w-0">
                <h2 className="text-xs font-bold text-white truncate">
                  Panel 1 · Tokens Editables
                </h2>
                <p className="text-[10px] text-neutral-300/80 truncate">
                  Reclamo de temas ({CREATOR_TOP_THEMES.length}) y fuentes ({CREATOR_UNLOCKABLE_FONTS.length})
                </p>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-mono text-emerald-200 shrink-0">
              {activeCount}/{tokens.length} activos
            </span>
          </div>

          <div className="p-3 space-y-2.5 touch-scroll-y flex-1 min-h-0">
            {/* Add New Token Form */}
            <form
              onSubmit={handleCreateToken}
              className="rounded-xl bg-black/35 border border-white/10 p-2.5 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-amber-200 flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5" />
                  Añadir Token Nuevo
                </span>
                <button
                  type="button"
                  onClick={() => setNewActive((prev) => !prev)}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                    newActive
                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-500/20 border-rose-500/40 text-rose-200'
                  }`}
                >
                  {newActive ? 'Estado: Activo' : 'Estado: De baja'}
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setNewRewardKind('theme');
                    setNewCode(generateRandomCodeForTheme(newThemeId));
                  }}
                  className={`flex-1 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                    newRewardKind === 'theme'
                      ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                      : 'bg-neutral-950 border-white/10 text-neutral-400 hover:text-white'
                  }`}
                >
                  Tema ({CREATOR_TOP_THEMES.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNewRewardKind('font');
                    const meta = getUnlockableFontMeta(newFontId);
                    setNewCode(meta ? meta.suggestedCode : generateRandomCodeForFont(newFontId));
                  }}
                  className={`flex-1 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                    newRewardKind === 'font'
                      ? 'bg-violet-500/20 border-violet-400/60 text-violet-200'
                      : 'bg-neutral-950 border-white/10 text-neutral-400 hover:text-white'
                  }`}
                >
                  Fuente ({CREATOR_UNLOCKABLE_FONTS.length})
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  ref={codeInputRef}
                  type="text"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                  placeholder="Escribe código del token..."
                  maxLength={40}
                  className="flex-1 min-w-0 bg-neutral-950 border border-neutral-700 focus:border-amber-400 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold tracking-wider text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    setNewCode(
                      newRewardKind === 'font'
                        ? generateRandomCodeForFont(newFontId)
                        : generateRandomCodeForTheme(newThemeId)
                    )
                  }
                  className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 shrink-0"
                  title="Generar código sugerido"
                >
                  <Dices className="w-3.5 h-3.5" />
                </button>
              </div>

              {newRewardKind === 'theme' ? (
                <select
                  value={newThemeId}
                  onChange={(e) => setNewThemeId(e.target.value as UnlockableThemeId)}
                  className="w-full bg-neutral-950 border border-neutral-700 focus:border-amber-400 rounded-lg px-2 py-1.5 text-[11px] text-white outline-none"
                >
                  {CREATOR_TOP_THEMES.map((theme) => (
                    <option key={theme.id} value={theme.id}>
                      {theme.label} ({theme.franchise})
                    </option>
                  ))}
                </select>
              ) : (
                <div className="space-y-1">
                  <select
                    value={newFontId}
                    onChange={(e) => setNewFontId(e.target.value as UnlockableFontId)}
                    className="w-full bg-neutral-950 border border-neutral-700 focus:border-violet-400 rounded-lg px-2 py-1.5 text-[11px] text-white outline-none"
                  >
                    {UNLOCKABLE_FONT_CATEGORIES.map((cat) => (
                      <optgroup key={cat} label={cat}>
                        {CREATOR_UNLOCKABLE_FONTS.filter((f) => f.category === cat).map((font) => (
                          <option key={font.id} value={font.id}>
                            {font.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  {(() => {
                    const meta = getUnlockableFontMeta(newFontId);
                    if (!meta) return null;
                    return (
                      <div className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-neutral-950/90 border border-white/10">
                        <span className="text-[10px] text-violet-300 truncate">{meta.category}</span>
                        <span
                          className="text-xs text-white truncate"
                          style={{ fontFamily: getStudioFontCssFamily(meta.id) }}
                        >
                          {meta.sampleText}
                        </span>
                      </div>
                    );
                  })()}
                </div>
              )}

              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="Nota opcional..."
                  maxLength={80}
                  className="flex-1 min-w-0 bg-neutral-950 border border-neutral-800 rounded-lg px-2.5 py-1.5 text-[11px] text-neutral-200 placeholder:text-neutral-500 outline-none"
                />
                <button
                  type="submit"
                  disabled={creatingToken}
                  className="px-3 py-1.5 rounded-lg bg-neutral-200 hover:bg-white text-neutral-950 text-[11px] font-bold flex items-center gap-1 shrink-0 disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{creatingToken ? 'Creando...' : 'Añadir Token'}</span>
                </button>
              </div>
            </form>

            {/* Token List */}
            {loadingTokens ? (
              <div className="text-[11px] text-neutral-400 text-center py-4">
                Cargando tokens del creador...
              </div>
            ) : tokens.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 p-3 text-center text-[11px] text-neutral-400">
                Aún no hay tokens creados. Añade uno arriba o elige uno de los {CREATOR_TOP_THEMES.length} temas o {CREATOR_UNLOCKABLE_FONTS.length} fuentes abajo.
              </div>
            ) : (
              <div className="space-y-2">
                {tokens.map((token) => (
                  <TokenRowEditor
                    key={token.id}
                    token={token}
                    busy={busyTokenId === token.id}
                    onSave={handleSaveToken}
                    onToggleActive={handleToggleTokenActive}
                    onDelete={handleDeleteToken}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* PANEL 2: All Unlockable Themes (71) & Text Fonts (80) */}
        <section className="frosted-matte border border-white/15 rounded-2xl flex flex-col min-h-0 flex-1 shadow-2xl overflow-hidden">
          <div className="px-3.5 py-2 border-b border-white/10 space-y-2 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {catalogMode === 'fonts' ? (
                  <Type className="w-4 h-4 text-violet-300 shrink-0" />
                ) : (
                  <Sparkles className="w-4 h-4 text-sky-300 shrink-0" />
                )}
                <div className="min-w-0">
                  <h2 className="text-xs font-bold text-white truncate">
                    {catalogMode === 'fonts'
                      ? `Panel 2 · Fuentes Texto (${CREATOR_UNLOCKABLE_FONTS.length})`
                      : `Panel 2 · Temas Top (${CREATOR_TOP_THEMES.length})`}
                  </h2>
                  <p className="text-[10px] text-neutral-300/80 truncate">
                    {catalogMode === 'fonts'
                      ? 'Tipografías canjeables por token · Vista en vivo'
                      : 'Sorpresas ocultas hasta reclamar token · Pruébalos en vivo'}
                  </p>
                </div>
              </div>
              {catalogMode === 'themes' && CREATOR_TOP_THEMES.some((t) => t.id === glassMode) && (
                <button
                  type="button"
                  onClick={handleRestorePreviousTheme}
                  className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-neutral-200 flex items-center gap-1 shrink-0"
                  title="Salir de la prueba y restaurar tema anterior"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Restaurar</span>
                </button>
              )}
              {catalogMode === 'fonts' && (previewFontId || uiFont !== 'default') && (
                <button
                  type="button"
                  onClick={handleRestorePreviousFont}
                  className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-neutral-200 flex items-center gap-1 shrink-0"
                  title="Salir de la prueba y restaurar fuente anterior de la UI"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Restaurar</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-1 bg-black/40 p-0.5 rounded-xl border border-white/10">
              <button
                type="button"
                onClick={() => setCatalogMode('themes')}
                className={`py-1 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition-colors ${
                  catalogMode === 'themes'
                    ? 'bg-sky-400/20 border border-sky-400/50 text-sky-100'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                <span>Temas ({CREATOR_TOP_THEMES.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setCatalogMode('fonts')}
                className={`py-1 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition-colors ${
                  catalogMode === 'fonts'
                    ? 'bg-violet-400/20 border border-violet-400/50 text-violet-100'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <Type className="w-3 h-3" />
                <span>Fuentes ({CREATOR_UNLOCKABLE_FONTS.length})</span>
              </button>
            </div>
          </div>

          {catalogMode === 'themes' ? (
            <>
              {/* Filter pills & quick search for Themes */}
              <div className="px-3 pt-2 space-y-1.5 shrink-0">
                <div className="flex items-center gap-1 flex-wrap">
                  {[
                    { id: 'all' as const, label: `Todos (${CREATOR_TOP_THEMES.length})` },
                    { id: 'new' as const, label: `Nuevos (${CREATOR_TOP_THEMES.filter((t) => t.isNew).length})` },
                    { id: 'movies' as const, label: 'Películas' },
                    { id: 'series' as const, label: 'Series/Anime' },
                    { id: 'games' as const, label: 'Juegos' },
                    { id: 'custom' as const, label: 'Fondo' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setThemeFilter(tab.id)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                        themeFilter === tab.id
                          ? 'bg-sky-400/20 border-sky-400/60 text-sky-200'
                          : 'bg-black/30 border-white/10 text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <Search className="w-3 h-3 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={themeSearch}
                    onChange={(e) => setThemeSearch(e.target.value)}
                    placeholder="Buscar Simpsons, Bob Esponja, anime o juego..."
                    aria-label="Buscar temas desbloqueables"
                    className="w-full bg-neutral-950/90 border border-white/10 focus:border-sky-400/60 rounded-lg pl-7 pr-6 py-1 text-[11px] text-neutral-100 placeholder:text-neutral-500 outline-none"
                  />
                  {themeSearch && (
                    <button
                      type="button"
                      onClick={() => setThemeSearch('')}
                      aria-label="Limpiar búsqueda de temas"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 text-neutral-400 hover:text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Filter pills & quick search for 80 Fonts */}
              <div className="px-3 pt-2 space-y-1.5 shrink-0">
                <div className="flex items-center gap-1 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setFontCategoryFilter('all')}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold border whitespace-nowrap shrink-0 transition-colors ${
                      fontCategoryFilter === 'all'
                        ? 'bg-violet-400/20 border-violet-400/60 text-violet-200'
                        : 'bg-black/30 border-white/10 text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    Todas ({CREATOR_UNLOCKABLE_FONTS.length})
                  </button>
                  {UNLOCKABLE_FONT_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFontCategoryFilter(cat)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border whitespace-nowrap shrink-0 transition-colors ${
                        fontCategoryFilter === cat
                          ? 'bg-violet-400/20 border-violet-400/60 text-violet-200'
                          : 'bg-black/30 border-white/10 text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="relative">
                    <Search className="w-3 h-3 text-neutral-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={fontSearch}
                      onChange={(e) => setFontSearch(e.target.value)}
                      placeholder="Buscar fuente..."
                      aria-label="Buscar fuentes desbloqueables"
                      className="w-full bg-neutral-950/90 border border-white/10 focus:border-violet-400/60 rounded-lg pl-6 pr-5 py-1 text-[11px] text-neutral-100 placeholder:text-neutral-500 outline-none"
                    />
                    {fontSearch && (
                      <button
                        type="button"
                        onClick={() => setFontSearch('')}
                        aria-label="Limpiar búsqueda de fuentes"
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 text-neutral-400 hover:text-white"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={fontSampleDraft}
                    onChange={(e) => setFontSampleDraft(e.target.value)}
                    placeholder="Texto de prueba..."
                    maxLength={40}
                    aria-label="Texto de prueba para fuentes"
                    className="w-full bg-neutral-950/90 border border-white/10 focus:border-violet-400/60 rounded-lg px-2 py-1 text-[11px] text-neutral-100 placeholder:text-neutral-500 outline-none"
                  />
                </div>
              </div>
            </>
          )}

          {/* Target selector for "Añadir a Token" */}
          <div className="px-3 py-2 border-b border-white/10 bg-black/25 flex items-center gap-2 shrink-0 mt-1.5">
            <Tag className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="text-[10px] text-neutral-300 shrink-0">Destino:</span>
            <select
              value={assignTargetTokenId}
              onChange={(e) => setAssignTargetTokenId(e.target.value)}
              className="flex-1 min-w-0 bg-neutral-950 border border-neutral-700 rounded-lg px-2 py-1 text-[11px] text-white outline-none"
            >
              <option value="__new__">+ Cargar en Nuevo Token</option>
              {tokens.map((tok) => (
                <option key={tok.id} value={tok.id}>
                  Actualizar token: {tok.code} ({tok.active ? 'Activo' : 'De baja'})
                </option>
              ))}
            </select>
          </div>

          <div className="p-3 space-y-2 touch-scroll-y flex-1 min-h-0">
            {catalogMode === 'themes' ? (
              <>
                {glassMode === 'custom-image' && (
                  <CustomThemeImageControl compact />
                )}

                {filteredCatalog.length === 0 && (
                  <div className="rounded-xl border border-dashed border-white/15 p-4 text-center text-[11px] text-neutral-400">
                    No se encontraron temas con ese filtro o búsqueda.
                  </div>
                )}

                {filteredCatalog.map((theme, idx) => {
                  const isTesting = glassMode === theme.id;
                  const stats = tokenCountByTheme[theme.id];
                  const previewStyle = getGlassModePreviewStyle(
                    theme.id,
                    DEFAULT_UI_GLASS_COLOR,
                    DEFAULT_UI_GLASS_BLUR
                  );

                  return (
                    <div
                      key={theme.id}
                      className={`rounded-xl border p-2.5 space-y-2 transition-all ${
                        isTesting
                          ? 'bg-white/12 border-amber-300/75 shadow-lg'
                          : 'bg-black/30 border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div
                          className="w-12 h-10 rounded-lg border shrink-0 flex items-center justify-center"
                          style={previewStyle}
                        >
                          <span className="text-[9px] font-black text-white drop-shadow">
                            #{idx + 1}
                          </span>
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-white truncate">
                              {theme.label}
                            </span>
                            {theme.isNew && (
                              <span className="px-1.5 py-0.2 rounded bg-sky-500/20 border border-sky-400/50 text-[9px] font-bold text-sky-200 shrink-0">
                                NUEVO
                              </span>
                            )}
                            {theme.category.includes('Videojuego') ? (
                              <Gamepad2 className="w-3 h-3 text-amber-300 shrink-0" />
                            ) : theme.category.includes('Película') ? (
                              <Film className="w-3 h-3 text-rose-300 shrink-0" />
                            ) : (
                              <Tv className="w-3 h-3 text-sky-300 shrink-0" />
                            )}
                          </div>
                          <div className="text-[10px] font-semibold text-amber-200/90 truncate">
                            {theme.franchise} · {theme.category}
                          </div>
                          <p className="text-[10px] text-neutral-300/80 leading-snug mt-0.5 line-clamp-2">
                            {theme.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-1.5 pt-0.5">
                        <span className="text-[10px] font-mono text-neutral-400">
                          {stats
                            ? `${stats.active} activo${stats.active === 1 ? '' : 's'} / ${stats.total} token${stats.total === 1 ? '' : 's'}`
                            : 'Sin token aún'}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handlePreviewTheme(theme.id)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 border transition-colors ${
                              isTesting
                                ? 'bg-amber-400 border-amber-200 text-neutral-950'
                                : 'bg-neutral-800 hover:bg-neutral-700 border-neutral-600 text-white'
                            }`}
                          >
                            <Eye className="w-3 h-3" />
                            <span>{isTesting ? 'Probando' : 'Probar'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleAddThemeToToken(theme.id)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 text-[10px] font-bold flex items-center gap-1"
                            title={
                              assignTargetTokenId === '__new__'
                                ? 'Cargar este tema en un nuevo token editable'
                                : 'Asignar este tema al token seleccionado'
                            }
                          >
                            <Plus className="w-3 h-3" />
                            <span>Añadir a Token</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </>
            ) : (
              <>
                {previewFontId && (() => {
                  const previewMeta = getUnlockableFontMeta(previewFontId);
                  if (!previewMeta) return null;
                  return (
                    <div className="rounded-xl border border-violet-400/60 bg-violet-950/40 p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold text-violet-200 uppercase tracking-wide">
                          Aplicada en UI: {previewMeta.label}
                        </span>
                        <span className="text-[10px] font-mono text-violet-300/90">
                          {previewMeta.suggestedCode}
                        </span>
                      </div>
                      <div
                        className="text-xl text-white leading-snug break-words px-2 py-2 rounded-lg bg-black/45 border border-white/10"
                        style={{ fontFamily: getStudioFontCssFamily(previewMeta.id) }}
                      >
                        {fontSampleDraft.trim() || `${previewMeta.sampleText} · JD studio 2D`}
                      </div>
                    </div>
                  );
                })()}

                {filteredFontCatalog.length === 0 && (
                  <div className="rounded-xl border border-dashed border-white/15 p-4 text-center text-[11px] text-neutral-400">
                    No se encontraron fuentes con ese filtro o búsqueda.
                  </div>
                )}

                {filteredFontCatalog.map((font, idx) => {
                  const isPreview = previewFontId === font.id || uiFont === font.id;
                  const stats = tokenCountByFont[font.id];
                  const sample = fontSampleDraft.trim() || font.sampleText;

                  return (
                    <div
                      key={font.id}
                      className={`rounded-xl border p-2.5 space-y-2 transition-all ${
                        isPreview
                          ? 'bg-violet-500/15 border-violet-300/75 shadow-lg'
                          : 'bg-black/30 border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: font.accentHex }}
                            />
                            <span className="text-xs font-bold text-white truncate">
                              #{idx + 1} {font.label}
                            </span>
                          </div>
                          <div className="text-[10px] font-semibold text-violet-200/90 truncate">
                            {font.category} · <span className="font-mono text-neutral-300">{font.suggestedCode}</span>
                          </div>
                        </div>
                        <span className="text-[10px] font-mono text-neutral-400 shrink-0">
                          {stats
                            ? `${stats.active} act.`
                            : 'Sin token'}
                        </span>
                      </div>

                      <div
                        className="px-2.5 py-2 rounded-lg bg-neutral-950/80 border border-white/10 text-base text-white truncate"
                        style={{ fontFamily: getStudioFontCssFamily(font.id) }}
                        title={sample}
                      >
                        {sample}
                      </div>

                      <p className="text-[10px] text-neutral-300/80 leading-snug line-clamp-2">
                        {font.description}
                      </p>

                      <div className="flex items-center justify-end gap-1.5 pt-0.5">
                        <button
                          type="button"
                          onClick={() => handlePreviewFont(font.id)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 border transition-colors ${
                            isPreview
                              ? 'bg-violet-400 border-violet-200 text-neutral-950'
                              : 'bg-neutral-800 hover:bg-neutral-700 border-neutral-600 text-white'
                          }`}
                        >
                          <Eye className="w-3 h-3" />
                          <span>{isPreview ? 'En UI' : 'Probar en UI'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleAddFontToToken(font.id)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 text-[10px] font-bold flex items-center gap-1"
                          title={
                            assignTargetTokenId === '__new__'
                              ? 'Cargar esta fuente en un nuevo token editable'
                              : 'Asignar esta fuente al token seleccionado'
                          }
                        >
                          <Plus className="w-3 h-3" />
                          <span>Añadir a Token</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </section>
      </div>
    </aside>
    <CreatorInviteEditorModal
      open={inviteEditorOpen}
      user={user}
      onClose={() => setInviteEditorOpen(false)}
    />
    </>
  );
};
