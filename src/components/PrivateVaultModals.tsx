import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Cloud,
  Eye,
  EyeOff,
  Film,
  FolderLock,
  KeyRound,
  Lock,
  LogIn,
  Pencil,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CANVAS_PRESETS, PAPER_COLORS } from '../data/presets';
import {
  PrivateProjectPublicSummary,
  Project,
  ProjectMode,
  UnlockedPrivateSession,
} from '../types/animation';
import {
  createPrivateVault,
  deletePrivateVault,
  LEGACY_PASSWORD_REQUIRED,
  unlockPrivateVault,
  updatePrivateVaultCredentialsAndName,
} from '../utils/privateVaultApi';
import {
  formatFirebaseAuthError,
  signInWithGoogle,
  useFirebaseAuthState,
} from '../utils/firebaseClient';
import { UnauthorizedDomainNotice } from './UnauthorizedDomainNotice';
import { EditableNumericBadge } from './EditableNumericBadge';
import { isCreatorUser } from '../utils/themeTokens';

interface CreatePrivateVaultModalProps {
  open: boolean;
  onClose: () => void;
  existingProjects: Project[];
  preselectedSourceProjectId?: string | null;
  onCreated: (
    session: UnlockedPrivateSession,
    options: { openImmediately: boolean; removeSourceProjectId?: string }
  ) => void;
}

export const CreatePrivateVaultModal: React.FC<CreatePrivateVaultModalProps> = ({
  open,
  onClose,
  existingProjects,
  preselectedSourceProjectId,
  onCreated,
}) => {
  const [sourceType, setSourceType] = useState<'new' | 'existing' | 'import'>('new');
  const [publicName, setPublicName] = useState('');
  const [ownerAlias, setOwnerAlias] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // New project configuration
  const [mode, setMode] = useState<ProjectMode>('animation');
  const [selectedPresetId, setSelectedPresetId] = useState('mobile-vertical');
  const [width, setWidth] = useState(1080);
  const [height, setHeight] = useState(1920);
  const [fps, setFps] = useState(12);
  const [paperColor, setPaperColor] = useState('#ffffff');
  const [initialFrames, setInitialFrames] = useState(4);

  // Existing project / JSON import
  const [selectedExistingId, setSelectedExistingId] = useState<string>(
    existingProjects[0]?.id || ''
  );
  const [moveInsteadOfCopy, setMoveInsteadOfCopy] = useState(false);
  const [importedJsonProject, setImportedJsonProject] = useState<Project | null>(null);
  const [openImmediately, setOpenImmediately] = useState(true);

  const { user: firebaseUser } = useFirebaseAuthState();
  const [authLoading, setAuthLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError('');
    setUnauthorizedDomain(null);
    if (!ownerAlias && firebaseUser?.displayName) {
      setOwnerAlias(firebaseUser.displayName.slice(0, 50));
    }
    if (preselectedSourceProjectId) {
      const found = existingProjects.find((p) => p.id === preselectedSourceProjectId);
      if (found) {
        setSourceType('existing');
        setSelectedExistingId(found.id);
        setPublicName(found.name);
        setMoveInsteadOfCopy(true);
        return;
      }
    }
    if (!selectedExistingId && existingProjects[0]) {
      setSelectedExistingId(existingProjects[0].id);
    }
  }, [open, preselectedSourceProjectId, existingProjects, firebaseUser?.displayName]);

  if (!open || typeof document === 'undefined') return null;

  const passwordStrength =
    password.length >= 10
      ? { label: 'Fuerte', color: 'text-emerald-400' }
      : password.length >= 6
      ? { label: 'Media', color: 'text-amber-400' }
      : password.length > 0
      ? { label: 'Corta (mín. 4)', color: 'text-rose-400' }
      : null;

  const handleFileImport = (file: File) => {
    setError('');
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || '{}')) as Project;
        if (
          !parsed ||
          typeof parsed.width !== 'number' ||
          typeof parsed.height !== 'number' ||
          !Array.isArray(parsed.layers) ||
          !Array.isArray(parsed.frames)
        ) {
          setError('Archivo .json inválido para proyecto de JD studio.');
          return;
        }
        setImportedJsonProject(parsed);
        if (!publicName.trim() && parsed.name) {
          setPublicName(parsed.name);
        }
      } catch {
        setError('No se pudo leer el archivo JSON.');
      }
    };
    reader.readAsText(file);
  };

  const handleConnectGoogle = async () => {
    setError('');
    setUnauthorizedDomain(null);
    setAuthLoading(true);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      const formatted = formatFirebaseAuthError(err);
      if (formatted.unauthorizedDomain) {
        setUnauthorizedDomain(formatted.unauthorizedDomain);
      } else if (!formatted.cancelled) {
        setError(formatted.message);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const buildValidatedProject = (): {
    cleanName: string;
    projectToEncrypt: Project;
    removeSourceProjectId?: string;
  } | null => {
    const cleanName = publicName.trim();
    if (!cleanName) {
      setError('Ingresa un nombre público para poder buscar este proyecto.');
      return null;
    }
    if (password.length < 4) {
      setError('La contraseña debe tener al menos 4 caracteres.');
      return null;
    }
    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return null;
    }

    let projectToEncrypt: Project;
    let removeSourceProjectId: string | undefined;

    if (sourceType === 'existing') {
      const source = existingProjects.find((p) => p.id === selectedExistingId);
      if (!source) {
        setError('Selecciona un proyecto existente válido.');
        return null;
      }
      projectToEncrypt = {
        ...JSON.parse(JSON.stringify(source)),
        id: `proj-priv-${Date.now()}`,
        name: cleanName,
        updatedAt: Date.now(),
      };
      if (moveInsteadOfCopy && existingProjects.length > 1) {
        removeSourceProjectId = source.id;
      }
    } else if (sourceType === 'import') {
      if (!importedJsonProject) {
        setError('Sube un archivo .json de animación o dibujo para cifrarlo.');
        return null;
      }
      projectToEncrypt = {
        ...JSON.parse(JSON.stringify(importedJsonProject)),
        id: `proj-priv-${Date.now()}`,
        name: cleanName,
        updatedAt: Date.now(),
      };
    } else {
      const safeW = Math.max(128, Math.min(4096, Number(width) || 1080));
      const safeH = Math.max(128, Math.min(4096, Number(height) || 1920));
      const safeFps = Math.max(1, Math.min(60, Math.round(fps) || 12));
      const frameCount = mode === 'drawing' ? 1 : Math.max(1, Math.round(initialFrames) || 1);
      projectToEncrypt = {
        id: `proj-priv-${Date.now()}`,
        name: cleanName,
        mode,
        width: safeW,
        height: safeH,
        dpi: 150,
        fps: safeFps,
        paperColor,
        updatedAt: Date.now(),
        layers: [
          { id: 'layer-sketch', name: 'Boceto', visible: true, opacity: 1 },
          { id: 'layer-ink', name: 'Tinta', visible: true, opacity: 1 },
        ],
        frames: Array.from({ length: frameCount }, (_, i) => ({
          id: `f-${Date.now()}-${i}`,
          elements: [],
        })),
      };
    }

    return { cleanName, projectToEncrypt, removeSourceProjectId };
  };

  const executeCreateVault = async (skipGooglePrompt: boolean) => {
    setError('');
    setUnauthorizedDomain(null);
    const built = buildValidatedProject();
    if (!built) return;

    setSubmitting(true);
    try {
      if (!skipGooglePrompt && (!firebaseUser || !firebaseUser.emailVerified)) {
        try {
          await signInWithGoogle();
        } catch (authErr: any) {
          const formatted = formatFirebaseAuthError(authErr);
          if (formatted.unauthorizedDomain) {
            setUnauthorizedDomain(formatted.unauthorizedDomain);
            return;
          }
          if (!formatted.cancelled) {
            setError(formatted.message);
            return;
          }
        }
      }

      const { session } = await createPrivateVault({
        publicName: built.cleanName,
        ownerAlias,
        password,
        project: built.projectToEncrypt,
      });

      setPassword('');
      setConfirmPassword('');
      setPublicName('');
      setOwnerAlias('');
      setImportedJsonProject(null);
      onCreated(session, {
        openImmediately,
        removeSourceProjectId: built.removeSourceProjectId,
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || 'No se pudo cifrar y crear el proyecto remoto cifrado.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await executeCreateVault(false);
  };

  return createPortal(
    <div
      onClick={onClose}
      onWheel={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[110] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 md:p-4"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="frosted-matte border border-white/15 rounded-3xl w-full max-w-xl max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden studio-modal-content"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-300 shrink-0">
              <FolderLock className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-white truncate">
                Crear Proyecto Remoto Cifrado
              </h2>
              <p className="text-[11px] text-neutral-300/80 truncate">
                Cifrado AES-256 con contraseña del dueño · Buscable por nombre público
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-neutral-200 shrink-0 studio-interactive"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 touch-scroll-y flex-1 min-h-0">
          {error && (
            <div className="bg-rose-950/70 border border-rose-500/50 text-rose-200 rounded-xl px-3.5 py-2.5 text-xs">
              {error}
            </div>
          )}

          {unauthorizedDomain && (
            <UnauthorizedDomainNotice
              domain={unauthorizedDomain}
              onDismiss={() => setUnauthorizedDomain(null)}
              extraAction={{
                label: 'Guardar solo en este servidor',
                disabled: submitting,
                onClick: () => void executeCreateVault(true),
              }}
            />
          )}

          {/* Cloud Publishing Status */}
          {firebaseUser && firebaseUser.emailVerified ? (
            <div className="bg-emerald-950/45 border border-emerald-500/35 rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-emerald-200">
              <Cloud className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="truncate">
                Nube conectada ({firebaseUser.displayName || firebaseUser.email}) · Buscable por tus amigos en cualquier dispositivo
              </span>
            </div>
          ) : (
            <div className="bg-sky-950/45 border border-sky-500/35 rounded-2xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-sky-100">
              <div className="flex items-start gap-2 min-w-0">
                <Cloud className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <span className="leading-snug">
                  Conecta tu cuenta Google para publicar en la nube compartida y que tus amigos lo encuentren al buscarlo.
                </span>
              </div>
              <button
                type="button"
                disabled={authLoading}
                onClick={handleConnectGoogle}
                className="px-3 py-1.5 bg-sky-400 hover:bg-sky-300 disabled:opacity-60 text-neutral-950 font-bold rounded-xl text-[11px] flex items-center justify-center gap-1.5 shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                {authLoading ? 'Conectando...' : 'Conectar Google'}
              </button>
            </div>
          )}

          {/* Public Name & Owner */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-neutral-200 mb-1.5">
                Nombre público (buscable) *
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={publicName}
                onChange={(e) => setPublicName(e.target.value)}
                placeholder="Ej. Escena Secreta Ep. 3"
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-emerald-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                Dueño / Creador (opcional)
              </label>
              <input
                type="text"
                maxLength={50}
                value={ownerAlias}
                onChange={(e) => setOwnerAlias(e.target.value)}
                placeholder="Ej. Tu nombre o estudio"
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-neutral-400"
              />
            </div>
          </div>

          {/* Password Setup */}
          <div className="bg-neutral-950/80 border border-neutral-800 rounded-2xl p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
                Contraseña de acceso y cifrado
              </span>
              {passwordStrength && (
                <span className={`text-[11px] font-semibold ${passwordStrength.color}`}>
                  {passwordStrength.label}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Crea una contraseña"
                  autoComplete="new-password"
                  className="w-full bg-neutral-900 border border-neutral-700 rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-emerald-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white p-1"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirmar contraseña"
                autoComplete="new-password"
                className="w-full bg-neutral-900 border border-neutral-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-emerald-400"
              />
            </div>

            <p className="text-[11px] text-neutral-400 leading-snug">
              Todo el contenido guardado (fotogramas, capas, trazos, pinceles y audio) se cifra localmente con esta contraseña antes de guardarse. Sin ella nadie podrá ver ni modificar el proyecto.
            </p>
          </div>

          {/* Content Source Tabs */}
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-neutral-200">
              ¿Qué habrá guardado dentro de este proyecto remoto cifrado?
            </label>
            <div className="grid grid-cols-3 gap-1.5 bg-neutral-950 p-1 rounded-xl border border-neutral-800">
              <button
                type="button"
                onClick={() => setSourceType('new')}
                className={`py-2 px-2 rounded-lg text-xs font-semibold transition-colors ${
                  sourceType === 'new'
                    ? 'bg-neutral-200 text-neutral-950'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Nuevo proyecto
              </button>
              <button
                type="button"
                onClick={() => setSourceType('existing')}
                className={`py-2 px-2 rounded-lg text-xs font-semibold transition-colors ${
                  sourceType === 'existing'
                    ? 'bg-neutral-200 text-neutral-950'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Proyecto actual
              </button>
              <button
                type="button"
                onClick={() => setSourceType('import')}
                className={`py-2 px-2 rounded-lg text-xs font-semibold transition-colors ${
                  sourceType === 'import'
                    ? 'bg-neutral-200 text-neutral-950'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Importar .json
              </button>
            </div>

            {sourceType === 'new' && (
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-3.5 space-y-3.5">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMode('animation')}
                    className={`p-2.5 rounded-xl border text-left flex items-center gap-2 ${
                      mode === 'animation'
                        ? 'bg-neutral-800 border-neutral-400 text-white'
                        : 'bg-neutral-900/60 border-neutral-800 text-neutral-400'
                    }`}
                  >
                    <Film className="w-4 h-4 shrink-0" />
                    <div>
                      <div className="text-xs font-bold">Animación 2D</div>
                      <div className="text-[10px] text-neutral-400">Con fotogramas</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('drawing')}
                    className={`p-2.5 rounded-xl border text-left flex items-center gap-2 ${
                      mode === 'drawing'
                        ? 'bg-neutral-800 border-neutral-400 text-white'
                        : 'bg-neutral-900/60 border-neutral-800 text-neutral-400'
                    }`}
                  >
                    <Pencil className="w-4 h-4 shrink-0" />
                    <div>
                      <div className="text-xs font-bold">Dibujo Normal</div>
                      <div className="text-[10px] text-neutral-400">Solo lienzo y capas</div>
                    </div>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {CANVAS_PRESETS.slice(0, 3).map((preset) => (
                    <button
                      type="button"
                      key={preset.id}
                      onClick={() => {
                        setSelectedPresetId(preset.id);
                        setWidth(preset.width);
                        setHeight(preset.height);
                      }}
                      className={`p-2 rounded-xl border text-left ${
                        selectedPresetId === preset.id
                          ? 'bg-neutral-800 border-neutral-400 text-white'
                          : 'bg-neutral-900/60 border-neutral-800 text-neutral-400'
                      }`}
                    >
                      <div className="text-[11px] font-semibold truncate">{preset.name}</div>
                      <div className="text-[10px] font-mono tabular-nums">
                        {preset.width}×{preset.height}
                      </div>
                    </button>
                  ))}
                </div>

                {mode === 'animation' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-neutral-400">FPS (1–60)</span>
                        <EditableNumericBadge
                          value={fps}
                          min={1}
                          max={60}
                          suffix=" fps"
                          compact
                          ariaLabel="FPS del proyecto remoto"
                          onChange={(val) => setFps(val)}
                        />
                      </div>
                      <div className="flex gap-1 bg-neutral-900 p-1 rounded-xl border border-neutral-800">
                        {[8, 12, 24, 60].map((v) => (
                          <button
                            type="button"
                            key={v}
                            onClick={() => setFps(v)}
                            className={`flex-1 py-1 rounded-lg text-xs font-mono tabular-nums ${
                              fps === v ? 'bg-neutral-200 text-neutral-950 font-bold' : 'text-neutral-400'
                            }`}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-neutral-400">Fotogramas</span>
                        <EditableNumericBadge
                          value={initialFrames}
                          min={1}
                          suffix=" fot."
                          compact
                          ariaLabel="Fotogramas iniciales del proyecto remoto"
                          onChange={(val) => setInitialFrames(val)}
                        />
                      </div>
                      <div className="flex gap-1 bg-neutral-900 p-1 rounded-xl border border-neutral-800">
                        {[2, 4, 8, 12].map((c) => (
                          <button
                            type="button"
                            key={c}
                            onClick={() => setInitialFrames(c)}
                            className={`flex-1 py-1 rounded-lg text-xs font-mono tabular-nums ${
                              initialFrames === c ? 'bg-neutral-200 text-neutral-950 font-bold' : 'text-neutral-400'
                            }`}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <span className="text-[11px] text-neutral-400 block mb-1">Papel inicial</span>
                  <div className="flex gap-1.5">
                    {PAPER_COLORS.slice(0, 4).map((c) => (
                      <button
                        type="button"
                        key={c.value}
                        onClick={() => setPaperColor(c.value)}
                        className={`flex-1 py-1.5 px-2 rounded-xl border text-[11px] flex items-center justify-center gap-1.5 ${
                          paperColor === c.value
                            ? 'border-neutral-400 bg-neutral-800 text-white'
                            : 'border-neutral-800 bg-neutral-900 text-neutral-400'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-neutral-500"
                          style={{
                            backgroundColor: c.value === 'transparent' ? '#262626' : c.value,
                          }}
                        />
                        <span className="truncate">{c.label.split(' ')[0]}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {sourceType === 'existing' && (
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-3.5 space-y-3">
                {existingProjects.length === 0 ? (
                  <p className="text-xs text-neutral-400">
                    No hay proyectos guardados aún en Inicio.
                  </p>
                ) : (
                  <>
                    <div>
                      <label className="text-[11px] text-neutral-400 block mb-1.5">
                        Elige un proyecto (animación 2D o dibujo ya guardado) para cifrarlo dentro:
                      </label>
                      <select
                        value={selectedExistingId}
                        onChange={(e) => {
                          const id = e.target.value;
                          setSelectedExistingId(id);
                          const proj = existingProjects.find((p) => p.id === id);
                          if (proj && !publicName.trim()) setPublicName(proj.name);
                        }}
                        className="w-full bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2.5 text-sm text-white outline-none"
                      >
                        {existingProjects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} · {p.mode === 'drawing' ? 'Solo Dibujo' : `${p.frames.length} fot. (${p.fps} FPS)`}
                          </option>
                        ))}
                      </select>
                    </div>

                    {existingProjects.length > 1 && (
                      <label className="flex items-center gap-2 text-xs text-neutral-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={moveInsteadOfCopy}
                          onChange={(e) => setMoveInsteadOfCopy(e.target.checked)}
                          className="rounded border-neutral-600 bg-neutral-900"
                        />
                        <span>Quitar copia pública de "Tus Proyectos" al moverlo a proyecto remoto cifrado</span>
                      </label>
                    )}
                  </>
                )}
              </div>
            )}

            {sourceType === 'import' && (
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-3.5 space-y-2.5">
                <label className="w-full py-4 px-3 rounded-xl border border-dashed border-neutral-700 hover:border-neutral-500 bg-neutral-900/60 flex flex-col items-center justify-center gap-1.5 cursor-pointer text-center">
                  <Upload className="w-5 h-5 text-emerald-400" />
                  <span className="text-xs font-semibold text-white">
                    {importedJsonProject
                      ? `Cargado: "${importedJsonProject.name}" (${importedJsonProject.frames.length} fot.)`
                      : 'Seleccionar respaldo .json de animación 2D o dibujo'}
                  </span>
                  <span className="text-[11px] text-neutral-400">
                    Se cifrará completamente con tu contraseña al guardar
                  </span>
                  <input
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileImport(f);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            )}
          </div>

          <label className="flex items-center gap-2 text-xs text-neutral-300 cursor-pointer">
            <input
              type="checkbox"
              checked={openImmediately}
              onChange={(e) => setOpenImmediately(e.target.checked)}
              className="rounded border-neutral-600 bg-neutral-900"
            />
            <span>Abrir estudio automáticamente después de crear el proyecto remoto cifrado</span>
          </label>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/10 frosted-matte-subtle shrink-0">
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-neutral-950 text-sm font-bold rounded-2xl transition-all flex items-center justify-center gap-2 min-h-[46px] shadow-lg"
          >
            <ShieldCheck className="w-4 h-4" />
            {submitting ? 'Cifrando proyecto...' : 'Crear y Cifrar Proyecto Remoto'}
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
};

interface UnlockPrivateVaultModalProps {
  vault: PrivateProjectPublicSummary | null;
  mode: 'open' | 'delete';
  legacyMigrationHint?: boolean;
  onClose: () => void;
  onUnlocked: (session: UnlockedPrivateSession) => void;
  onDeleted: (vaultId: string) => void;
}

export const UnlockPrivateVaultModal: React.FC<UnlockPrivateVaultModalProps> = ({
  vault,
  mode,
  legacyMigrationHint = false,
  onClose,
  onUnlocked,
  onDeleted,
}) => {
  const { user: firebaseUser } = useFirebaseAuthState();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [error, setError] = useState('');
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<string | null>(null);

  useEffect(() => {
    if (vault) {
      setPassword('');
      setError('');
      setUnauthorizedDomain(null);
      setShowPassword(false);
    }
  }, [vault?.id, mode]);

  if (!vault || typeof document === 'undefined') return null;

  const isDelete = mode === 'delete';
  const isCloudOwnedByOther = Boolean(
    isDelete &&
      vault.ownerUid &&
      firebaseUser?.uid !== vault.ownerUid &&
      !isCreatorUser(firebaseUser)
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isDelete) {
      setLoading(true);
      try {
        await deletePrivateVault(vault);
        setPassword('');
        onDeleted(vault.id);
        onClose();
      } catch (err: any) {
        setError(err?.message || 'No se pudo eliminar el proyecto remoto cifrado.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!password) {
      setError('Ingresa la contraseña del creador.');
      return;
    }

    setLoading(true);
    try {
      const session = await unlockPrivateVault(vault, password);
      setPassword('');
      onUnlocked(session);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Contraseña incorrecta.');
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div
      onClick={onClose}
      onWheel={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="frosted-matte border border-white/15 rounded-3xl w-full max-w-md max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden studio-modal-content"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${
                isDelete
                  ? 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                  : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
              }`}
            >
              {isDelete ? <Trash2 className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white truncate">
                {isDelete ? 'Eliminar Proyecto Remoto Cifrado' : 'Acceso a Proyecto Remoto Cifrado'}
              </h3>
              <p className="text-[11px] text-neutral-300/80 truncate">
                {vault.publicName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-neutral-200 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 touch-scroll-y flex-1 min-h-0">
          {/* Public Info Summary */}
          <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">{vault.publicName}</div>
              <div className="text-[11px] text-neutral-400 mt-0.5 font-mono truncate">
                {vault.mode === 'drawing'
                  ? `Solo Dibujo · ${vault.width}×${vault.height}`
                  : `Animación 2D · ${vault.frameCount} fot. · ${vault.fps} FPS`}
              </div>
              {vault.ownerAlias && (
                <div className="text-[10px] text-emerald-300/90 mt-0.5 truncate">
                  Dueño: {vault.ownerAlias}
                </div>
              )}
            </div>
            <span className="px-2 py-1 rounded-lg bg-neutral-900 border border-neutral-700 text-[10px] font-semibold text-neutral-300 shrink-0 flex items-center gap-1">
              <Lock className="w-3 h-3 text-emerald-400" />
              {vault.source === 'cloud' ? 'Nube' : vault.source === 'server' ? 'Servidor' : 'Cifrado'}
            </span>
          </div>

          {error && (
            <div className="bg-rose-950/75 border border-rose-500/50 text-rose-200 rounded-xl px-3.5 py-2.5 text-xs">
              {error}
            </div>
          )}

          {unauthorizedDomain && (
            <UnauthorizedDomainNotice
              domain={unauthorizedDomain}
              onDismiss={() => setUnauthorizedDomain(null)}
            />
          )}

          {isDelete ? (
            isCloudOwnedByOther ? (
              <div className="bg-amber-950/45 border border-amber-500/40 rounded-2xl p-3.5 text-xs text-amber-100 space-y-2.5">
                <p className="leading-relaxed">
                  Este proyecto fue publicado en la nube por su dueño. Inicia sesión con la cuenta Google del creador para poder eliminarlo.
                </p>
                {!firebaseUser && (
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={async () => {
                      setError('');
                      setUnauthorizedDomain(null);
                      setAuthLoading(true);
                      try {
                        await signInWithGoogle();
                      } catch (err: any) {
                        const formatted = formatFirebaseAuthError(err);
                        if (formatted.unauthorizedDomain) {
                          setUnauthorizedDomain(formatted.unauthorizedDomain);
                        } else if (!formatted.cancelled) {
                          setError(formatted.message);
                        }
                      } finally {
                        setAuthLoading(false);
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold text-[11px] inline-flex items-center gap-1.5"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    {authLoading ? 'Conectando...' : 'Conectar cuenta Google'}
                  </button>
                )}
              </div>
            ) : (
              <div className="bg-rose-950/35 border border-rose-500/35 rounded-2xl p-3.5 text-xs text-neutral-200 leading-relaxed">
                ¿Seguro que deseas eliminar permanentemente este proyecto remoto cifrado? Esta acción no se puede deshacer.
              </div>
            )
          ) : (
            <div className="space-y-3">
              {legacyMigrationHint && (
                <div className="bg-amber-950/50 border border-amber-500/40 rounded-2xl p-3 text-xs text-amber-100 leading-relaxed">
                  Este proyecto se cifró antes de activar el acceso directo de creador. Ingresa su contraseña una sola vez para abrirlo y convertirlo (después ya se abrirá sin contraseña).
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-neutral-200 mb-1.5">
                  Ingresa la contraseña creada por el dueño para descifrar y abrir:
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoFocus
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Contraseña del proyecto..."
                    autoComplete="current-password"
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-xl pl-3.5 pr-10 py-3 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-emerald-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white p-1"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || isCloudOwnedByOther}
            className={`w-full py-3 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 min-h-[46px] transition-all ${
              isDelete
                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                : 'bg-neutral-200 hover:bg-white text-neutral-950'
            } disabled:opacity-50`}
          >
            {isDelete ? <Trash2 className="w-4 h-4" /> : <Check className="w-4 h-4" />}
            {loading
              ? isDelete
                ? 'Eliminando proyecto...'
                : 'Descifrando proyecto...'
              : isDelete
              ? 'Eliminar Proyecto Remoto Cifrado'
              : 'Descifrar y Abrir Proyecto'}
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
};

function formatVaultUpdateError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  if (raw.toLowerCase().includes('missing or insufficient permissions') || raw.toLowerCase().includes('permission-denied')) {
    return 'Faltan permisos en Firestore para guardar cambios de este proyecto remoto. Publica las reglas actualizadas en Firebase Console → Reglas.';
  }
  return raw || 'No se pudieron guardar los cambios del proyecto remoto.';
}

interface EditPrivateVaultModalProps {
  vault: PrivateProjectPublicSummary | null;
  isCreatorMode: boolean;
  onClose: () => void;
  onUpdated: (updatedSummary: PrivateProjectPublicSummary) => void;
}

export const EditPrivateVaultModal: React.FC<EditPrivateVaultModalProps> = ({
  vault,
  isCreatorMode,
  onClose,
  onUpdated,
}) => {
  const { user: firebaseUser } = useFirebaseAuthState();
  const [publicName, setPublicName] = useState('');
  const [ownerAlias, setOwnerAlias] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [needsLegacyCurrentPassword, setNeedsLegacyCurrentPassword] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [error, setError] = useState('');
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<string | null>(null);

  useEffect(() => {
    if (!vault) return;
    setPublicName(vault.publicName || '');
    setOwnerAlias(vault.ownerAlias || '');
    setNewPassword('');
    setConfirmPassword('');
    setCurrentPassword('');
    setNeedsLegacyCurrentPassword(false);
    setShowPasswords(false);
    setError('');
    setUnauthorizedDomain(null);
  }, [vault?.id]);

  if (!vault || typeof document === 'undefined') return null;

  const needsCloudAuthForSave = Boolean(
    vault.source === 'cloud' && (!firebaseUser || !firebaseUser.emailVerified)
  );

  const handleConnectGoogle = async () => {
    setError('');
    setUnauthorizedDomain(null);
    setAuthLoading(true);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      const formatted = formatFirebaseAuthError(err);
      if (formatted.unauthorizedDomain) {
        setUnauthorizedDomain(formatted.unauthorizedDomain);
      } else if (!formatted.cancelled) {
        setError(formatted.message);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const passwordStrength =
    newPassword.length >= 10
      ? { label: 'Fuerte', color: 'text-emerald-400' }
      : newPassword.length >= 6
      ? { label: 'Media', color: 'text-amber-400' }
      : newPassword.length > 0
      ? { label: 'Corta (mín. 4)', color: 'text-rose-400' }
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanName = publicName.trim();
    if (!cleanName) {
      setError('El nombre público del proyecto no puede quedar vacío.');
      return;
    }
    if (newPassword && newPassword.length < 4) {
      setError('La nueva contraseña debe tener al menos 4 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Las contraseñas nuevas no coinciden.');
      return;
    }
    if (needsLegacyCurrentPassword && !currentPassword) {
      setError('Ingresa la contraseña actual de este proyecto antiguo para poder actualizarlo.');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await updatePrivateVaultCredentialsAndName({
        vault,
        newPublicName: cleanName,
        newOwnerAlias: ownerAlias,
        newPassword: newPassword || undefined,
        currentPassword: currentPassword || undefined,
      });
      onUpdated(updated);
      onClose();
    } catch (err: any) {
      const msg = err?.message || '';
      if (msg === LEGACY_PASSWORD_REQUIRED) {
        setNeedsLegacyCurrentPassword(true);
        setError('Este proyecto es de una versión anterior. Escribe su contraseña actual una sola vez para convertirlo y guardar tus cambios.');
      } else {
        setError(formatVaultUpdateError(err));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      onClick={onClose}
      onWheel={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[125] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="frosted-matte border border-white/15 rounded-3xl w-full max-w-md max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden studio-modal-content"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-sky-500/15 border border-sky-500/35 text-sky-300 flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white truncate">
                Editar Nombre y Contraseña
              </h3>
              <p className="text-[11px] text-neutral-300/80 truncate">
                {isCreatorMode ? 'Modo Creador JD studio' : 'Proyecto creado por ti'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-neutral-200 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 touch-scroll-y flex-1 min-h-0">
          {error && (
            <div className="bg-rose-950/75 border border-rose-500/50 text-rose-200 rounded-xl px-3.5 py-2.5 text-xs">
              {error}
            </div>
          )}

          {unauthorizedDomain && (
            <UnauthorizedDomainNotice
              domain={unauthorizedDomain}
              onDismiss={() => setUnauthorizedDomain(null)}
            />
          )}

          {needsCloudAuthForSave && (
            <div className="bg-sky-950/50 border border-sky-500/40 rounded-2xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-sky-100">
              <span className="leading-snug">
                Conecta tu cuenta Google para guardar el nombre y la nueva clave en la nube.
              </span>
              <button
                type="button"
                disabled={authLoading}
                onClick={handleConnectGoogle}
                className="px-3 py-1.5 bg-sky-400 hover:bg-sky-300 disabled:opacity-60 text-neutral-950 font-bold rounded-xl text-[11px] flex items-center justify-center gap-1.5 shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                {authLoading ? 'Conectando...' : 'Conectar Google'}
              </button>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-neutral-200 mb-1.5">
              Nombre público *
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={publicName}
              onChange={(e) => setPublicName(e.target.value)}
              placeholder="Nombre del proyecto remoto"
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-sky-400"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Dueño / Creador visible (opcional)
            </label>
            <input
              type="text"
              maxLength={50}
              value={ownerAlias}
              onChange={(e) => setOwnerAlias(e.target.value)}
              placeholder="Nombre del creador"
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-neutral-400"
            />
          </div>

          <div className="bg-neutral-950/80 border border-neutral-800 rounded-2xl p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-sky-400" />
                Cambiar contraseña (opcional)
              </span>
              {passwordStrength && (
                <span className={`text-[11px] font-semibold ${passwordStrength.color}`}>
                  {passwordStrength.label}
                </span>
              )}
            </div>

            {needsLegacyCurrentPassword && (
              <div className="relative">
                <input
                  type={showPasswords ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Contraseña actual (requerida 1 vez)"
                  className="w-full bg-neutral-900 border border-amber-500/60 rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-amber-400"
                />
              </div>
            )}

            <div className="relative">
              <input
                type={showPasswords ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nueva contraseña (dejar vacío para no cambiar)"
                autoComplete="new-password"
                className="w-full bg-neutral-900 border border-neutral-700 rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-sky-400"
              />
              <button
                type="button"
                onClick={() => setShowPasswords((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white p-1"
                tabIndex={-1}
              >
                {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {newPassword && (
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirmar nueva contraseña"
                autoComplete="new-password"
                className="w-full bg-neutral-900 border border-neutral-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-sky-400"
              />
            )}

            <p className="text-[11px] text-neutral-400 leading-snug">
              Si dejas la contraseña vacía, solo se actualizará el nombre sin modificar la clave actual.
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-2xl bg-sky-400 hover:bg-sky-300 disabled:opacity-50 text-neutral-950 text-sm font-bold flex items-center justify-center gap-2 min-h-[46px] transition-all shadow-lg"
          >
            <Check className="w-4 h-4" />
            {submitting ? 'Guardando cambios...' : 'Guardar Nombre y Contraseña'}
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
};
