import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { User } from 'firebase/auth';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crown,
  Download,
  ExternalLink,
  Eye,
  KeyRound,
  Lock,
  Package,
  PlugZap,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  clearJdArtworkStoredSession,
  fetchJdArtworkMaterials,
  fetchJdArtworkStatus,
  importJdArtworkMaterialToStudio,
  JdArtworkServerStatus,
  loadJdArtworkClientConfig,
  redeemJdArtworkAccessToken,
  saveJdArtworkClientConfig,
  saveJdArtworkServerConfig,
  testJdArtworkHealth,
  verifyJdArtworkSessionToken,
} from '../utils/jdArtworkApi';
import {
  buildJdArtworkPromptForGeminiHelium,
  canAccessArtworkMaterial,
  DEFAULT_JD_ARTWORK_BASE_URL,
  evaluateArtworkSessionAndToken,
  hasValidArtworkAccessToken,
  JdArtworkMaterialItem,
  JdArtworkMaterialsResponse,
} from '../utils/jdArtworkPure';
import { loadMaterialsFromDevice } from '../utils/deviceStorage';
import { UiGlassMode } from '../utils/uiGlassTheme';

interface JdArtworkMaterialsCarouselProps {
  firebaseUser: User | null;
  creatorMode: boolean;
  unlockedThemesCount: number;
  unlockedFontsCount: number;
  glassMode: UiGlassMode;
  embedded?: boolean;
}

const DEFAULT_CATEGORIES = ['Todos', 'Bocas', 'Ojos', 'Caras', 'Cuerpos', 'Fondos', 'Otros'];

export const JdArtworkMaterialsCarousel: React.FC<JdArtworkMaterialsCarouselProps> = ({
  firebaseUser,
  creatorMode,
  unlockedThemesCount,
  unlockedFontsCount,
  glassMode,
  embedded = false,
}) => {
  const isWin7 = glassMode === 'win7-aero';
  const scrollTrackRef = useRef<HTMLDivElement>(null);

  const [clientCfg, setClientCfg] = useState(() => loadJdArtworkClientConfig());
  const [serverStatus, setServerStatus] = useState<JdArtworkServerStatus | null>(null);
  const [materialsState, setMaterialsState] = useState<JdArtworkMaterialsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedQuery, setDebouncedQuery] = useState<string>('');

  // Token verifier panel
  const [tokenPanelOpen, setTokenPanelOpen] = useState<boolean>(false);
  const [tokenInput, setTokenInput] = useState<string>(() => loadJdArtworkClientConfig().manualTokenCode);
  const [tokenFeedback, setTokenFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [verifyingToken, setVerifyingToken] = useState<boolean>(false);

  // Creator / API settings modal + Gemini Helium Prompt modal
  const [configModalOpen, setConfigModalOpen] = useState<boolean>(false);
  const [configTab, setConfigTab] = useState<'connection' | 'prompt'>('connection');
  const [endpointDraft, setEndpointDraft] = useState<string>('');
  const [apiTokenDraft, setApiTokenDraft] = useState<string>('');
  const [healthTestState, setHealthTestState] = useState<{
    busy: boolean;
    ok?: boolean;
    message: string;
  }>({ busy: false, message: '' });
  const [configSaveBusy, setConfigSaveBusy] = useState<boolean>(false);
  const [configFeedback, setConfigFeedback] = useState<string>('');
  const [promptCopied, setPromptCopied] = useState<boolean>(false);

  // Material detail & studio library import state
  const [detailItem, setDetailItem] = useState<JdArtworkMaterialItem | null>(null);
  const [importedIds, setImportedIds] = useState<Set<string>>(new Set());
  const [importingId, setImportingId] = useState<string | null>(null);
  const [importFeedback, setImportFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [brokenImageIds, setBrokenImageIds] = useState<Set<string>>(new Set());

  const verifiedSessionOnMountRef = useRef<string | null>(null);

  const activeEndpointOverride = clientCfg.endpointOverride;
  const activeBearerToken =
    clientCfg.apiTokenOverride ||
    clientCfg.sessionToken ||
    (clientCfg.manualTokenActive ? clientCfg.manualTokenCode : '');

  const sessionTokenStatus = useMemo(() => {
    const serverCreatorVerified = Boolean(serverStatus?.creatorSession?.active);
    return evaluateArtworkSessionAndToken({
      userEmail: firebaseUser?.email || null,
      emailVerified: Boolean(firebaseUser?.emailVerified) || serverCreatorVerified,
      redeemedThemesCount: unlockedThemesCount,
      redeemedFontsCount: unlockedFontsCount,
      manualTokenActive: clientCfg.manualTokenActive,
      manualTokenCode: clientCfg.manualTokenCode,
      sessionToken: clientCfg.sessionToken,
      sessionExpiresAt: clientCfg.expiresAt,
      hasApiTokenConfigured: Boolean(serverStatus?.hasApiToken || clientCfg.apiTokenOverride),
    });
  }, [
    firebaseUser?.email,
    firebaseUser?.emailVerified,
    serverStatus?.creatorSession?.active,
    serverStatus?.hasApiToken,
    unlockedThemesCount,
    unlockedFontsCount,
    clientCfg.manualTokenActive,
    clientCfg.manualTokenCode,
    clientCfg.sessionToken,
    clientCfg.expiresAt,
    clientCfg.apiTokenOverride,
  ]);

  const isCreatorVerified = Boolean(creatorMode || sessionTokenStatus.creatorSessionActive);
  const hasUserAccessToken = hasValidArtworkAccessToken({
    creatorSessionActive: isCreatorVerified,
    manualTokenActive: clientCfg.manualTokenActive,
    manualTokenCode: clientCfg.manualTokenCode,
    sessionToken: clientCfg.sessionToken,
    sessionExpiresAt: clientCfg.expiresAt,
  });

  // Never allow stale client overrides or open API config modal outside creator session
  useEffect(() => {
    if (!isCreatorVerified && configModalOpen) {
      setConfigModalOpen(false);
    }
  }, [isCreatorVerified, configModalOpen]);

  const effectiveEndpointOverride = isCreatorVerified ? activeEndpointOverride : '';
  const effectiveBearerToken = isCreatorVerified
    ? activeBearerToken
    : clientCfg.sessionToken ||
      (clientCfg.manualTokenActive ? clientCfg.manualTokenCode : '');

  const geminiHeliumPrompt = useMemo(() => {
    const currentOrigin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://tu-jd-studio.onrender.com';
    return buildJdArtworkPromptForGeminiHelium(currentOrigin);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  // Track which materials are already saved in JD Studio local library
  useEffect(() => {
    let active = true;
    const syncImported = async () => {
      try {
        const mats = (await loadMaterialsFromDevice()) || [];
        if (!active) return;
        const next = new Set<string>();
        for (const mat of mats) {
          if (mat.id.startsWith('jdaw-')) {
            next.add(mat.id.slice(5));
          }
        }
        setImportedIds(next);
      } catch {
        // ignore
      }
    };
    void syncImported();
    window.addEventListener('jdstudio-materials-updated', syncImported);
    return () => {
      active = false;
      window.removeEventListener('jdstudio-materials-updated', syncImported);
    };
  }, []);

  const loadCarouselData = useCallback(async () => {
    setLoading(true);
    try {
      const [statusResult, materialsResult] = await Promise.all([
        fetchJdArtworkStatus(firebaseUser).catch(() => null),
        hasUserAccessToken
          ? fetchJdArtworkMaterials({
              firebaseUser,
              category: selectedCategory,
              q: debouncedQuery,
              page: 1,
              limit: 24,
              endpointOverride: effectiveEndpointOverride,
              creatorToken: effectiveBearerToken,
            })
          : Promise.resolve(null),
      ]);
      if (statusResult) {
        setServerStatus(statusResult);
      }
      if (materialsResult) {
        setMaterialsState(materialsResult);
      }
      setBrokenImageIds(new Set());
    } finally {
      setLoading(false);
    }
  }, [
    firebaseUser,
    hasUserAccessToken,
    selectedCategory,
    debouncedQuery,
    effectiveEndpointOverride,
    effectiveBearerToken,
  ]);

  useEffect(() => {
    void loadCarouselData();
  }, [loadCarouselData]);

  // Startup check: when a saved sessionToken exists in localStorage, verify its validity via POST /api/access-tokens/verify
  useEffect(() => {
    const savedSession = clientCfg.sessionToken;
    if (!savedSession) return;
    if (verifiedSessionOnMountRef.current === savedSession) return;
    verifiedSessionOnMountRef.current = savedSession;

    let cancelled = false;
    void (async () => {
      const verifyResult = await verifyJdArtworkSessionToken(
        savedSession,
        firebaseUser,
        effectiveEndpointOverride
      );
      if (cancelled) return;
      if (verifyResult.valid) {
        if (verifyResult.expiresAt !== undefined && verifyResult.expiresAt !== clientCfg.expiresAt) {
          const refreshed = saveJdArtworkClientConfig({
            expiresAt: verifyResult.expiresAt ?? null,
          });
          setClientCfg(refreshed);
        }
        return;
      }
      if (verifyResult.unauthorized) {
        const cleared = clearJdArtworkStoredSession();
        verifiedSessionOnMountRef.current = null;
        setClientCfg(cleared);
        setTokenInput('');
        setMaterialsState(null);
        setTokenFeedback({
          ok: false,
          text:
            verifyResult.error ||
            'Tu sesión de acceso expiró. Ingresa un nuevo código JD-XXXX-XXXX.',
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [clientCfg.sessionToken, clientCfg.expiresAt, firebaseUser, effectiveEndpointOverride]);

  const effectiveConfigured = Boolean(
    materialsState?.configured || serverStatus?.configured || effectiveEndpointOverride || DEFAULT_JD_ARTWORK_BASE_URL
  );
  const effectiveApiUrl = isCreatorVerified
    ? effectiveEndpointOverride || serverStatus?.apiUrl || DEFAULT_JD_ARTWORK_BASE_URL
    : '';

  const categoryTabs = useMemo(() => {
    const apiCats = materialsState?.categories || [];
    if (apiCats.length === 0) return DEFAULT_CATEGORIES;
    return Array.from(new Set(['Todos', ...apiCats]));
  }, [materialsState?.categories]);

  const openConfigModal = (initialTab: 'connection' | 'prompt' = 'connection') => {
    if (!isCreatorVerified) return;
    setConfigTab(initialTab);
    setEndpointDraft(effectiveApiUrl);
    setApiTokenDraft(clientCfg.apiTokenOverride);
    setHealthTestState({ busy: false, message: '' });
    setConfigFeedback('');
    setConfigModalOpen(true);
  };

  const handleVerifyToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyingToken(true);
    setTokenFeedback(null);
    try {
      const result = await redeemJdArtworkAccessToken(
        tokenInput,
        firebaseUser,
        effectiveEndpointOverride
      );
      if (result.ok && result.sessionToken) {
        verifiedSessionOnMountRef.current = result.sessionToken;
        const updated = saveJdArtworkClientConfig({
          manualTokenCode: result.code,
          manualTokenActive: true,
          sessionToken: result.sessionToken,
          expiresAt: result.expiresAt ?? null,
        });
        setClientCfg(updated);
        setTokenFeedback({ ok: true, text: result.message });
      } else {
        setTokenFeedback({ ok: false, text: result.message });
      }
    } finally {
      setVerifyingToken(false);
    }
  };

  const handleClearManualToken = () => {
    verifiedSessionOnMountRef.current = null;
    const updated = clearJdArtworkStoredSession();
    setClientCfg(updated);
    setTokenInput('');
    setMaterialsState(null);
    setTokenFeedback(null);
    if (!isCreatorVerified) {
      setTokenPanelOpen(false);
    }
  };

  const handleTestHealth = async () => {
    setHealthTestState({ busy: true, message: '' });
    try {
      const res = await testJdArtworkHealth(endpointDraft.trim(), firebaseUser);
      if (res.reachable) {
        setHealthTestState({
          busy: false,
          ok: true,
          message: `Conexión exitosa (HTTP ${res.status || 200}). Página de materiales lista.`,
        });
      } else if (!res.configured) {
        setHealthTestState({
          busy: false,
          ok: false,
          message: 'Ingresa primero la URL base de JD Artwork.',
        });
      } else {
        setHealthTestState({
          busy: false,
          ok: false,
          message: res.error || res.message || `No respondió /api/health (HTTP ${res.status || 'sin respuesta'}).`,
        });
      }
    } catch {
      setHealthTestState({
        busy: false,
        ok: false,
        message: 'No se pudo probar la conexión.',
      });
    }
  };

  const handleSaveConfigToDevice = () => {
    try {
      const updated = saveJdArtworkClientConfig({
        endpointOverride: endpointDraft.trim(),
        apiTokenOverride: apiTokenDraft.trim(),
      });
      setClientCfg(updated);
      setConfigFeedback('Configuración guardada en este dispositivo.');
      window.setTimeout(() => setConfigFeedback(''), 3500);
      void loadCarouselData();
    } catch (err: any) {
      setConfigFeedback(err?.message || 'URL inválida.');
    }
  };

  const handleSaveConfigToServer = async () => {
    setConfigSaveBusy(true);
    setConfigFeedback('');
    try {
      await saveJdArtworkServerConfig(firebaseUser, {
        apiUrl: endpointDraft.trim(),
        apiToken: apiTokenDraft.trim() || undefined,
      });
      const updated = saveJdArtworkClientConfig({
        endpointOverride: '',
        apiTokenOverride: '',
      });
      setClientCfg(updated);
      setConfigFeedback('URL de JD Artwork guardada globalmente en el servidor.');
      void loadCarouselData();
    } catch (err: any) {
      setConfigFeedback(err?.message || 'No se pudo guardar en el servidor.');
    } finally {
      setConfigSaveBusy(false);
    }
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(geminiHeliumPrompt);
      setPromptCopied(true);
      window.setTimeout(() => setPromptCopied(false), 2600);
    } catch {
      setPromptCopied(false);
    }
  };

  const handleImportMaterial = async (item: JdArtworkMaterialItem) => {
    if (!canAccessArtworkMaterial(item, sessionTokenStatus)) {
      setTokenPanelOpen(true);
      setImportFeedback({
        ok: false,
        text: item.creatorOnly
          ? 'Este material requiere sesión de creador activa.'
          : 'Este material requiere un token activo o sesión de creador.',
      });
      return;
    }

    setImportingId(item.id);
    setImportFeedback(null);
    try {
      const { alreadyExisted } = await importJdArtworkMaterialToStudio(
        item,
        effectiveEndpointOverride,
        effectiveBearerToken
      );
      setImportedIds((prev) => new Set(prev).add(item.id));
      setImportFeedback({
        ok: true,
        text: alreadyExisted
          ? `"${item.title}" actualizado en la herramienta de Materiales del lienzo (${item.studioCategory}).`
          : `"${item.title}" guardado en la herramienta de Materiales del lienzo (${item.studioCategory}).`,
      });
      window.setTimeout(() => setImportFeedback(null), 4000);
    } catch (err: any) {
      setImportFeedback({
        ok: false,
        text: err?.message || 'No se pudo guardar este material.',
      });
    } finally {
      setImportingId(null);
    }
  };

  const scrollCarouselBy = (direction: -1 | 1) => {
    const el = scrollTrackRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.75));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  const items = materialsState?.items || [];

  return (
    <section
      id="jd-artwork-materials-carousel"
      aria-label="Materiales de JD Artwork"
      className={embedded ? 'space-y-4' : 'pt-8 border-t border-neutral-800/80 space-y-5'}
    >
      {/* Header + Live Session/Token Verification Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          {!embedded && (
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center border shrink-0 ${
                    isWin7
                      ? 'bg-sky-600/20 border-sky-400/40 text-sky-200'
                      : 'bg-neutral-800 border-neutral-700 text-sky-300'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold tracking-tight text-neutral-100">
                  Materiales de JD Artwork
                </h2>
              </div>
              <span className="text-xs font-medium text-neutral-400">
                Página de materiales
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-300">
            {isCreatorVerified ? (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                  <span>
                    Sesión de creador: <strong className="text-emerald-300">Activa</strong>
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <KeyRound
                    className={`w-3.5 h-3.5 shrink-0 ${
                      sessionTokenStatus.tokenActive ? 'text-sky-300' : 'text-neutral-500'
                    }`}
                  />
                  <span>
                    Token:{' '}
                    <strong
                      className={
                        sessionTokenStatus.tokenActive ? 'text-sky-300' : 'text-neutral-400'
                      }
                    >
                      {sessionTokenStatus.activeTokenLabel}
                    </strong>
                  </span>
                </span>
                {effectiveConfigured && effectiveApiUrl && (
                  <span className="inline-flex items-center gap-1.5 text-neutral-400 max-w-full">
                    <PlugZap className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate max-w-[230px]">{effectiveApiUrl}</span>
                  </span>
                )}
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <KeyRound
                  className={`w-3.5 h-3.5 shrink-0 ${
                    hasUserAccessToken ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                />
                <span>
                  {hasUserAccessToken ? (
                    <>
                      Acceso activo:{' '}
                      <strong className="text-emerald-300">
                        {clientCfg.manualTokenCode ? `Token ${clientCfg.manualTokenCode}` : 'Sesión JD Artwork'}
                      </strong>
                    </>
                  ) : (
                    <strong className="text-neutral-200">Requiere token de acceso vigente</strong>
                  )}
                </span>
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(isCreatorVerified || hasUserAccessToken) && (
            <button
              type="button"
              onClick={() => setTokenPanelOpen((v) => !v)}
              className="px-3.5 py-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-xs font-semibold text-neutral-200 flex items-center gap-2 min-h-[42px] studio-interactive"
            >
              <KeyRound className="w-3.5 h-3.5 text-sky-300" />
              <span>
                {tokenPanelOpen
                  ? 'Ocultar Token'
                  : isCreatorVerified
                  ? 'Verificar Token'
                  : 'Cambiar Token'}
              </span>
            </button>
          )}

          {isCreatorVerified && (
            <button
              type="button"
              data-testid="jd-artwork-creator-api-btn"
              onClick={() => openConfigModal('connection')}
              className="px-3.5 py-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-xs font-semibold text-neutral-200 flex items-center gap-2 min-h-[42px] studio-interactive"
            >
              <Settings2 className="w-3.5 h-3.5 text-neutral-300" />
              <span>{effectiveConfigured ? 'API JD Artwork' : 'Conectar API'}</span>
            </button>
          )}

          {(isCreatorVerified || hasUserAccessToken) && (
            <button
              type="button"
              onClick={() => void loadCarouselData()}
              disabled={loading}
              aria-label="Actualizar materiales de JD Artwork"
              className="px-3 py-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-xs font-semibold text-neutral-200 flex items-center gap-1.5 min-h-[42px] disabled:opacity-50 studio-interactive"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Actualizar</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Token Verification Drawer */}
      {tokenPanelOpen && (
        <div className="bg-neutral-900/90 border border-neutral-800 rounded-2xl p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-neutral-100">
                {isCreatorVerified
                  ? 'Verificación de Token o Sesión de Creador'
                  : 'Token de acceso de JD Artwork'}
              </h3>
              <p className="text-xs text-neutral-400">
                {isCreatorVerified
                  ? `${sessionTokenStatus.summaryText}. Ingresa un código de token emitido por el creador para validar acceso en este carrusel.`
                  : 'Ingresa un token de acceso de JD Artwork vigente para explorar e importar los materiales.'}
              </p>
            </div>
            {clientCfg.manualTokenActive && (
              <button
                type="button"
                onClick={handleClearManualToken}
                className="self-start sm:self-auto px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs text-neutral-300"
              >
                Quitar token ({clientCfg.manualTokenCode})
              </button>
            )}
          </div>

          <form onSubmit={handleVerifyToken} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value.toUpperCase())}
              placeholder="Ej: JD-XXXX-XXXX"
              aria-label="Código de token"
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-neutral-700 text-sm text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-sky-400 min-h-[42px]"
            />
            <button
              type="submit"
              disabled={verifyingToken || !tokenInput.trim()}
              className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center justify-center gap-2 min-h-[42px] disabled:opacity-50 studio-interactive"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{verifyingToken ? 'Verificando...' : 'Verificar Token'}</span>
            </button>
          </form>

          {tokenFeedback && (
            <p className={`text-xs font-medium ${tokenFeedback.ok ? 'text-emerald-300' : 'text-amber-300'}`}>
              {tokenFeedback.text}
            </p>
          )}
        </div>
      )}

      {/* Import Feedback Banner */}
      {importFeedback && (
        <div
          className={`rounded-xl px-4 py-2.5 border text-xs font-medium flex items-center justify-between gap-2 ${
            importFeedback.ok
              ? 'bg-emerald-950/50 border-emerald-700/60 text-emerald-200'
              : 'bg-amber-950/50 border-amber-700/60 text-amber-200'
          }`}
        >
          <span>{importFeedback.text}</span>
          <button
            type="button"
            onClick={() => setImportFeedback(null)}
            aria-label="Cerrar aviso"
            className="text-current opacity-70 hover:opacity-100"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Carousel Area */}
      {!isCreatorVerified && !hasUserAccessToken ? (
        <div
          data-testid="jd-artwork-token-gate"
          className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-4"
        >
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-300">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Acceso a JD Artwork</span>
            </div>
            <h3 className="text-base font-bold text-neutral-100">
              Ingresa un token de acceso de JD Artwork vigente
            </h3>
            <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
              Para ver e importar los materiales de JD Artwork en tu estudio, valida un token de acceso vigente.
            </p>
          </div>

          <form onSubmit={handleVerifyToken} className="flex flex-col sm:flex-row gap-2.5 max-w-xl">
            <input
              type="text"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value.toUpperCase())}
              placeholder="Ej: JD-XXXX-XXXX"
              aria-label="Token de acceso de JD Artwork"
              data-testid="jd-artwork-token-input"
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-neutral-700 text-sm text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-sky-400 min-h-[44px]"
            />
            <button
              type="submit"
              disabled={verifyingToken || !tokenInput.trim()}
              data-testid="jd-artwork-token-submit"
              className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center justify-center gap-2 min-h-[44px] disabled:opacity-50 studio-interactive"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{verifyingToken ? 'Validando...' : 'Validar acceso'}</span>
            </button>
          </form>

          {tokenFeedback && (
            <p
              data-testid="jd-artwork-token-feedback"
              className={`text-xs font-medium ${tokenFeedback.ok ? 'text-emerald-300' : 'text-amber-300'}`}
            >
              {tokenFeedback.text}
            </p>
          )}
        </div>
      ) : !effectiveConfigured && !loading ? (
        isCreatorVerified ? (
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                API de JD Artwork · Pendiente de conexión
              </div>
              <h3 className="text-base font-bold text-neutral-100">
                Conecta la API de JD Artwork para mostrar los materiales aquí
              </h3>
              <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                Este carrusel depende directamente de la API de JD Artwork (Página de materiales). Cuando crees los endpoints <code className="text-neutral-200">GET /api/materials</code> y <code className="text-neutral-200">GET /api/health</code> en tu otra sesión (<span className="text-neutral-200">jd artwork &lt;gemini helium&gt;</span>), conecta la URL aquí para explorar e importar materiales al estudio.
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-300">
                <span>
                  Estado verificado: <strong className="text-neutral-100">{sessionTokenStatus.summaryText}</strong>
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => openConfigModal('connection')}
                className="px-4 py-2.5 rounded-xl bg-neutral-100 hover:bg-white text-neutral-950 text-xs font-bold flex items-center justify-center gap-2 min-h-[44px] studio-interactive"
              >
                <PlugZap className="w-4 h-4" />
                <span>Conectar URL de JD Artwork</span>
              </button>
              <button
                type="button"
                onClick={() => openConfigModal('prompt')}
                className="px-4 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-100 text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px] studio-interactive"
              >
                <Copy className="w-4 h-4 text-sky-300" />
                <span>Prompt para JD Artwork</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 text-center space-y-2">
            <Package className="w-7 h-7 text-sky-300 mx-auto" />
            <div className="text-sm font-semibold text-neutral-100">
              Tu token de acceso está activo
            </div>
            <p className="text-xs text-neutral-400 max-w-md mx-auto">
              Los materiales de JD Artwork aparecerán aquí automáticamente en cuanto haya nuevos recursos disponibles.
            </p>
          </div>
        )
      ) : (
        <div className="space-y-3.5">
          {/* Category Filters + Search + Prev/Next Controls */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {categoryTabs.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap border transition-colors min-h-[36px] ${
                      active
                        ? 'bg-neutral-100 text-neutral-950 border-neutral-100'
                        : 'bg-neutral-900 text-neutral-300 border-neutral-800 hover:border-neutral-600'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-56">
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar material..."
                  aria-label="Buscar material en JD Artwork"
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-neutral-600 min-h-[38px]"
                />
              </div>

              <div className="hidden sm:flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => scrollCarouselBy(-1)}
                  aria-label="Desplazar carrusel a la izquierda"
                  className="w-9 h-9 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-200 flex items-center justify-center"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCarouselBy(1)}
                  aria-label="Desplazar carrusel a la derecha"
                  className="w-9 h-9 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-200 flex items-center justify-center"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Loading Skeleton */}
          {loading ? (
            <div className="flex gap-4 overflow-hidden">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="w-[248px] sm:w-[268px] shrink-0 bg-neutral-900 border border-neutral-800 rounded-2xl p-3 space-y-3 animate-pulse"
                >
                  <div className="h-36 rounded-xl bg-neutral-800" />
                  <div className="h-3.5 w-3/4 rounded bg-neutral-800" />
                  <div className="h-3 w-1/2 rounded bg-neutral-800" />
                  <div className="h-9 rounded-xl bg-neutral-800" />
                </div>
              ))}
            </div>
          ) : materialsState && !materialsState.ok ? (
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-sm font-bold text-amber-300">
                  {materialsState.reason === 'unauthorized'
                    ? isCreatorVerified
                      ? 'Acceso restringido por JD Artwork API'
                      : 'Tu token no tiene acceso o expiró'
                    : isCreatorVerified
                    ? 'No se pudieron obtener los materiales desde JD Artwork'
                    : 'No pudimos cargar los materiales en este momento'}
                </div>
                <p className="text-xs text-neutral-400">
                  {isCreatorVerified
                    ? materialsState.error ||
                      'Verifica que la API de JD Artwork esté en línea y devuelva JSON válido.'
                    : materialsState.reason === 'unauthorized'
                    ? materialsState.error ||
                      'Ingresa un token de acceso de JD Artwork vigente (JD-XXXX-XXXX) para continuar.'
                    : 'Verifica tu conexión o vuelve a intentarlo en unos segundos.'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void loadCarouselData()}
                  className="px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold text-neutral-100 min-h-[40px]"
                >
                  Reintentar
                </button>
                {isCreatorVerified ? (
                  <button
                    type="button"
                    onClick={() => openConfigModal('connection')}
                    className="px-3.5 py-2 rounded-xl bg-neutral-100 hover:bg-white text-neutral-950 text-xs font-bold min-h-[40px]"
                  >
                    Revisar URL
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setTokenPanelOpen(true)}
                    className="px-3.5 py-2 rounded-xl bg-neutral-100 hover:bg-white text-neutral-950 text-xs font-bold min-h-[40px]"
                  >
                    Cambiar Token
                  </button>
                )}
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 text-center space-y-2">
              <Package className="w-7 h-7 text-neutral-500 mx-auto" />
              <div className="text-sm font-semibold text-neutral-200">
                No hay materiales disponibles con este filtro
              </div>
              <p className="text-xs text-neutral-400">
                Prueba otra categoría o sube nuevos materiales en la página de materiales de JD Artwork.
              </p>
            </div>
          ) : (
            <div
              ref={scrollTrackRef}
              className="flex gap-3.5 overflow-x-auto snap-x snap-mandatory pb-2"
            >
              {items.map((item) => {
                const accessible = canAccessArtworkMaterial(item, sessionTokenStatus);
                const isImported = importedIds.has(item.id);
                const isBusy = importingId === item.id;
                const imgBroken = brokenImageIds.has(item.id);

                return (
                  <article
                    key={item.id}
                    className="w-[248px] sm:w-[272px] shrink-0 snap-start bg-neutral-900 border border-neutral-800 hover:border-neutral-600 rounded-2xl p-3 flex flex-col justify-between gap-3 studio-card-hover"
                  >
                    <div className="space-y-2.5">
                      {/* Preview Stage */}
                      <button
                        type="button"
                        onClick={() => setDetailItem(item)}
                        className="relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-neutral-200 border border-neutral-700/80 flex items-center justify-center group"
                        style={{
                          backgroundImage:
                            'linear-gradient(45deg, #d4d4d8 25%, transparent 25%), linear-gradient(-45deg, #d4d4d8 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #d4d4d8 75%), linear-gradient(-45deg, transparent 75%, #d4d4d8 75%)',
                          backgroundSize: '16px 16px',
                          backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0',
                        }}
                        title={`Ver detalles de ${item.title}`}
                      >
                        {!imgBroken ? (
                          <img
                            src={item.thumbnailUrl}
                            alt={item.title}
                            loading="lazy"
                            onError={() =>
                              setBrokenImageIds((prev) => new Set(prev).add(item.id))
                            }
                            className={`relative z-10 w-full h-full object-contain p-3 transition-transform duration-200 group-hover:scale-105 ${
                              !accessible ? 'blur-[2px] opacity-55' : ''
                            }`}
                          />
                        ) : (
                          <div className="relative z-10 flex flex-col items-center gap-1 text-neutral-600">
                            <Package className="w-7 h-7" />
                            <span className="text-[11px] font-semibold">{item.format.toUpperCase()}</span>
                          </div>
                        )}

                        {!accessible && (
                          <div className="absolute inset-0 z-20 bg-neutral-950/70 backdrop-blur-[1px] flex flex-col items-center justify-center gap-1.5 px-3 text-center">
                            <Lock className="w-5 h-5 text-amber-300" />
                            <span className="text-[11px] font-semibold text-neutral-100">
                              {item.creatorOnly
                                ? 'Requiere sesión de creador'
                                : 'Requiere token activo'}
                            </span>
                          </div>
                        )}
                      </button>

                      {/* Metadata (max 2 clean lines) */}
                      <div className="space-y-0.5 min-w-0">
                        <h3 className="text-sm font-bold text-neutral-100 truncate">
                          {item.title}
                        </h3>
                        <p className="text-[11px] text-neutral-400 truncate">
                          {item.category} · {item.author} · {item.width}×{item.height}
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailItem(item)}
                        className="px-2.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold text-neutral-200 flex items-center justify-center gap-1.5 min-h-[40px] studio-interactive"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Ver</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleImportMaterial(item)}
                        disabled={isBusy}
                        data-testid={`jd-artwork-save-btn-${item.id}`}
                        className={`px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 min-h-[40px] studio-interactive disabled:opacity-50 ${
                          !accessible
                            ? 'bg-amber-950/70 hover:bg-amber-900/70 border border-amber-700/60 text-amber-200'
                            : isImported
                            ? 'bg-emerald-950/80 hover:bg-emerald-900/70 border border-emerald-700/70 text-emerald-200'
                            : 'bg-neutral-100 hover:bg-white text-neutral-950'
                        }`}
                      >
                        {isBusy ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : !accessible ? (
                          <Lock className="w-3.5 h-3.5" />
                        ) : isImported ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {isBusy
                            ? 'Guardando...'
                            : !accessible
                            ? 'Validar'
                            : isImported
                            ? 'Guardado'
                            : 'Guardar'}
                        </span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Config + Prompt Modal (Creator Session Only) */}
      {isCreatorVerified &&
        configModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setConfigModalOpen(false)}
            onWheel={(e) => e.stopPropagation()}
            className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Configurar API de JD Artwork"
              className="bg-neutral-900 border border-neutral-700 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-neutral-800">
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-neutral-100 truncate">
                    Integración con JD Artwork API
                  </h3>
                  <p className="text-xs text-neutral-400">
                    {sessionTokenStatus.summaryText}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setConfigModalOpen(false)}
                  aria-label="Cerrar configuración de JD Artwork"
                  className="w-9 h-9 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 flex items-center justify-center shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2 border-b border-neutral-800 pb-3">
                <button
                  type="button"
                  onClick={() => setConfigTab('connection')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold min-h-[38px] ${
                    configTab === 'connection'
                      ? 'bg-neutral-100 text-neutral-950'
                      : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  }`}
                >
                  Conexión y Token
                </button>
                <button
                  type="button"
                  onClick={() => setConfigTab('prompt')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold min-h-[38px] ${
                    configTab === 'prompt'
                      ? 'bg-neutral-100 text-neutral-950'
                      : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  }`}
                >
                  Prompt para JD Artwork
                </button>
              </div>

              {configTab === 'connection' ? (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="jd-artwork-url-input"
                      className="block text-xs font-semibold text-neutral-200"
                    >
                      URL base de JD Artwork
                    </label>
                    <input
                      id="jd-artwork-url-input"
                      type="url"
                      value={endpointDraft}
                      onChange={(e) => setEndpointDraft(e.target.value)}
                      placeholder={DEFAULT_JD_ARTWORK_BASE_URL}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-neutral-700 text-sm text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-sky-400"
                    />
                    <p className="text-[11px] text-neutral-400">
                      JD Studio consultará automáticamente <code className="text-neutral-300">/api/materials</code> y <code className="text-neutral-300">/api/health</code> sobre esta URL.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="jd-artwork-token-input"
                      className="block text-xs font-semibold text-neutral-200"
                    >
                      Token de API / Creador (Opcional)
                    </label>
                    <input
                      id="jd-artwork-token-input"
                      type="password"
                      value={apiTokenDraft}
                      onChange={(e) => setApiTokenDraft(e.target.value)}
                      placeholder="Bearer token o X-JD-Creator-Token"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-neutral-700 text-sm text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-sky-400"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleTestHealth()}
                      disabled={healthTestState.busy}
                      className="px-3.5 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold text-neutral-100 min-h-[40px]"
                    >
                      {healthTestState.busy ? 'Probando...' : 'Probar Conexión'}
                    </button>

                    <button
                      type="button"
                      onClick={handleSaveConfigToDevice}
                      className="px-3.5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold min-h-[40px]"
                    >
                      Guardar en este dispositivo
                    </button>

                    {(creatorMode || sessionTokenStatus.creatorSessionActive) && (
                      <button
                        type="button"
                        onClick={() => void handleSaveConfigToServer()}
                        disabled={configSaveBusy}
                        className="px-3.5 py-2.5 rounded-xl bg-neutral-100 hover:bg-white text-neutral-950 text-xs font-bold flex items-center gap-1.5 min-h-[40px]"
                      >
                        <Crown className="w-3.5 h-3.5 text-amber-600" />
                        <span>
                          {configSaveBusy ? 'Guardando...' : 'Publicar URL Global (Creador)'}
                        </span>
                      </button>
                    )}
                  </div>

                  {healthTestState.message && (
                    <p
                      className={`text-xs font-medium ${
                        healthTestState.ok ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {healthTestState.message}
                    </p>
                  )}

                  {configFeedback && (
                    <p className="text-xs font-medium text-sky-300">{configFeedback}</p>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-neutral-300">
                      Copia y pega este prompt en tu sesión <strong className="text-neutral-100">jd artwork &lt;gemini helium&gt;</strong>:
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleCopyPrompt()}
                      className="px-3 py-2 rounded-xl bg-neutral-100 hover:bg-white text-neutral-950 text-xs font-bold flex items-center gap-1.5 shrink-0 min-h-[38px]"
                    >
                      {promptCopied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{promptCopied ? 'Copiado' : 'Copiar Prompt'}</span>
                    </button>
                  </div>
                  <pre className="p-3.5 rounded-xl bg-neutral-950 border border-neutral-800 text-[11px] leading-relaxed text-neutral-200 whitespace-pre-wrap max-h-[48vh] overflow-y-auto font-mono">
                    {geminiHeliumPrompt}
                  </pre>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}

      {/* Material Detail Modal ("Página de Materiales" Inspector) */}
      {detailItem &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setDetailItem(null)}
            onWheel={(e) => e.stopPropagation()}
            className="fixed inset-0 z-[125] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label={`Detalle del material ${detailItem.title}`}
              className="bg-neutral-900 border border-neutral-700 rounded-2xl w-full max-w-xl p-5 space-y-4 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                    JD Artwork · {detailItem.category} → {detailItem.studioCategory}
                  </div>
                  <h3 className="text-lg font-bold text-neutral-100 truncate">
                    {detailItem.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailItem(null)}
                  aria-label="Cerrar vista de material"
                  className="w-9 h-9 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 flex items-center justify-center shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div
                className="w-full aspect-[16/10] rounded-xl bg-neutral-200 border border-neutral-700 flex items-center justify-center overflow-hidden p-4"
                style={{
                  backgroundImage:
                    'linear-gradient(45deg, #d4d4d8 25%, transparent 25%), linear-gradient(-45deg, #d4d4d8 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #d4d4d8 75%), linear-gradient(-45deg, transparent 75%, #d4d4d8 75%)',
                  backgroundSize: '18px 18px',
                  backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0',
                }}
              >
                <img
                  src={detailItem.imageUrl}
                  alt={detailItem.title}
                  className="w-full h-full object-contain"
                />
              </div>

              {detailItem.description && (
                <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                  {detailItem.description}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-400">
                <span>Autor: <strong className="text-neutral-200">{detailItem.author}</strong></span>
                <span>Dimensiones: <strong className="text-neutral-200">{detailItem.width}×{detailItem.height}px</strong></span>
                <span>Formato: <strong className="text-neutral-200">{detailItem.format.toUpperCase()}</strong></span>
                {detailItem.requiresToken && (
                  <span className="text-amber-300 font-semibold">Requiere token o sesión de creador</span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-neutral-800">
                {detailItem.sourcePageUrl && (
                  <a
                    href={detailItem.sourcePageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold text-neutral-200 flex items-center gap-1.5 min-h-[42px]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Abrir en JD Artwork</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => void handleImportMaterial(detailItem)}
                  disabled={importingId === detailItem.id}
                  data-testid="jd-artwork-detail-save-btn"
                  className="px-4 py-2.5 rounded-xl bg-neutral-100 hover:bg-white text-neutral-950 text-xs font-bold flex items-center gap-2 min-h-[42px]"
                >
                  {importingId === detailItem.id ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : importedIds.has(detailItem.id) ? (
                    <Check className="w-4 h-4 text-emerald-700" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>
                    {importingId === detailItem.id
                      ? 'Guardando...'
                      : importedIds.has(detailItem.id)
                      ? 'Guardado'
                      : 'Guardar'}
                  </span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
};
