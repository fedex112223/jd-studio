import React, { useEffect, useMemo, useState } from 'react';
import { Film, LogIn, Palette, Upload, X } from 'lucide-react';
import { Project } from '../types/animation';
import {
  CommunityPost,
  FEED_DESCRIPTION_MAX_LENGTH,
  FEED_TITLE_MAX_LENGTH,
  PublishProgress,
  formatCommunityFeedError,
  publishCommunityPost,
  renderCompressedFeedThumbnail,
} from '../utils/communityFeedApi';
import {
  formatFirebaseAuthError,
  signInWithGoogle,
  useFirebaseAuthState,
} from '../utils/firebaseClient';
import { PublicProfile } from '../utils/userProfileApi';
import { UnauthorizedDomainNotice } from './UnauthorizedDomainNotice';

interface PublishToTikTokModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentProject: Project | null;
  savedProjects: Project[];
  userProfile?: PublicProfile | null;
  onSuccess: (post: CommunityPost) => void;
}

export const PublishToTikTokModal: React.FC<PublishToTikTokModalProps> = ({
  isOpen,
  onClose,
  currentProject,
  savedProjects,
  userProfile,
  onSuccess,
}) => {
  const { user: firebaseUser } = useFirebaseAuthState();
  const isVerified = Boolean(firebaseUser && firebaseUser.emailVerified);

  const availableProjects = useMemo(() => {
    const list: Project[] = [];
    const seen = new Set<string>();
    if (currentProject) {
      list.push(currentProject);
      seen.add(currentProject.id);
    }
    for (const p of savedProjects) {
      if (!seen.has(p.id)) {
        list.push(p);
        seen.add(p.id);
      }
    }
    return list;
  }, [currentProject, savedProjects]);

  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [previewLoading, setPreviewLoading] = useState<boolean>(false);
  const [publishing, setPublishing] = useState<boolean>(false);
  const [progress, setProgress] = useState<PublishProgress | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [rulesUrl, setRulesUrl] = useState<string | undefined>(undefined);
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<string | null>(null);

  // Reset and sync selected project every time the modal opens
  useEffect(() => {
    if (!isOpen) return;
    const initial = currentProject ?? availableProjects[0] ?? null;
    setSelectedProjectId(initial?.id ?? '');
    setTitle((initial?.name ?? '').slice(0, FEED_TITLE_MAX_LENGTH));
    setDescription('');
    setErrorMsg('');
    setRulesUrl(undefined);
    setUnauthorizedDomain(null);
    setProgress(null);
  }, [isOpen, currentProject, availableProjects]);

  const targetProject = useMemo(
    () => availableProjects.find((p) => p.id === selectedProjectId) ?? availableProjects[0] ?? null,
    [availableProjects, selectedProjectId]
  );

  // Render crisp preview thumbnail for the selected project
  useEffect(() => {
    if (!isOpen || !isVerified || !targetProject) {
      setPreviewUrl('');
      return;
    }
    let cancelled = false;
    setPreviewLoading(true);
    renderCompressedFeedThumbnail(targetProject)
      .then((url) => {
        if (!cancelled) {
          setPreviewUrl(url);
          setPreviewLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPreviewUrl('');
          setPreviewLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, isVerified, targetProject]);

  if (!isOpen) return null;

  const handleSelectProject = (nextId: string) => {
    setSelectedProjectId(nextId);
    const found = availableProjects.find((p) => p.id === nextId);
    if (found) {
      setTitle(found.name.slice(0, FEED_TITLE_MAX_LENGTH));
    }
    setErrorMsg('');
    setRulesUrl(undefined);
  };

  const handleSignIn = async () => {
    try {
      setAuthBusy(true);
      setErrorMsg('');
      setUnauthorizedDomain(null);
      await signInWithGoogle();
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      if (formatted.unauthorizedDomain) {
        setUnauthorizedDomain(formatted.unauthorizedDomain);
      } else if (!formatted.cancelled) {
        setErrorMsg(formatted.message);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !firebaseUser.emailVerified) {
      setErrorMsg('Debes iniciar sesión con Google para publicar en el feed.');
      return;
    }
    if (!targetProject) {
      setErrorMsg('Selecciona una animación o un dibujo para compartir.');
      return;
    }
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setErrorMsg('Escribe un título para tu publicación.');
      return;
    }

    try {
      setPublishing(true);
      setErrorMsg('');
      setRulesUrl(undefined);
      const safePhotoUrl =
        userProfile?.avatarUrl && userProfile.avatarUrl.startsWith('https://')
          ? userProfile.avatarUrl
          : firebaseUser.photoURL;
      const created = await publishCommunityPost(
        {
          uid: firebaseUser.uid,
          displayName: userProfile?.displayName || firebaseUser.displayName,
          username: userProfile?.username || '',
          photoURL: safePhotoUrl,
          emailVerified: firebaseUser.emailVerified,
        },
        targetProject,
        cleanTitle,
        description,
        setProgress
      );
      setPublishing(false);
      setProgress(null);
      onSuccess(created);
      onClose();
    } catch (err) {
      setPublishing(false);
      setProgress(null);
      const formatted = formatCommunityFeedError(err);
      setErrorMsg(formatted.message);
      setRulesUrl(formatted.rulesConsoleUrl ?? formatted.upgradeUrl);
    }
  };

  const isDrawing = targetProject?.mode === 'drawing';

  return (
    <div
      className="fixed inset-0 z-[95] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm sm:p-4 tiktok-feed-surface"
      onClick={() => {
        if (!publishing) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="publish-feed-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg bg-[#111115] border-t sm:border border-white/12 rounded-t-3xl sm:rounded-2xl overflow-hidden flex flex-col max-h-[92dvh] tiktok-sheet-up"
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <span className="w-10 h-1 rounded-full bg-white/25" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <h2 id="publish-feed-title" className="text-base font-bold tiktok-keep-white tracking-tight">
            Publicar en el feed
          </h2>
          <button
            type="button"
            disabled={publishing}
            onClick={onClose}
            aria-label="Cerrar"
            className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center tiktok-keep-muted hover:text-white transition-colors disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {!isVerified ? (
            <div className="py-6 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#93c5fd]/10 border border-[#93c5fd]/25 flex items-center justify-center mx-auto jd-keep-sky">
                <LogIn className="w-6 h-6" />
              </div>
              <div className="space-y-1.5 max-w-sm mx-auto">
                <h3 className="text-base font-bold tiktok-keep-white">
                  Inicia sesión para compartir
                </h3>
                <p className="text-sm tiktok-keep-muted leading-relaxed">
                  Solo los usuarios registrados en JD Studio pueden publicar animaciones y dibujos, reaccionar con corazón y guardar obras.
                </p>
              </div>
              {unauthorizedDomain && (
                <div className="text-left">
                  <UnauthorizedDomainNotice
                    domain={unauthorizedDomain}
                    onDismiss={() => setUnauthorizedDomain(null)}
                  />
                </div>
              )}
              {errorMsg && (
                <p className="text-xs text-red-400 bg-red-950/40 border border-red-500/30 rounded-xl px-3.5 py-2.5 text-left">
                  {errorMsg}
                </p>
              )}
              <button
                type="button"
                disabled={authBusy}
                onClick={handleSignIn}
                className="w-full h-12 rounded-xl bg-[#c92a7e] hover:bg-[#dc398f] border border-[#93c5fd]/50 active:scale-[0.99] tiktok-keep-white font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
              >
                <LogIn className="w-4 h-4 jd-keep-sky" />
                {authBusy ? 'Conectando...' : 'Continuar con Google'}
              </button>
            </div>
          ) : availableProjects.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-[#93c5fd]/10 border border-[#93c5fd]/25 flex items-center justify-center mx-auto jd-keep-sky">
                <Film className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold tiktok-keep-white">No tienes obras todavía</h3>
              <p className="text-sm tiktok-keep-muted max-w-xs mx-auto">
                Crea una animación o un dibujo en JD Studio y vuelve aquí para compartirlo con la comunidad.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-[#93c5fd] hover:bg-[#bfdbfe] jd-keep-ink text-sm font-semibold transition-colors"
              >
                Entendido
              </button>
            </div>
          ) : (
            <form onSubmit={handlePublish} className="space-y-4">
              {errorMsg && (
                <div className="p-3 bg-red-950/50 border border-red-500/35 text-red-200 text-xs rounded-xl space-y-1.5 leading-relaxed">
                  <p>{errorMsg}</p>
                  {rulesUrl && (
                    <a
                      href={rulesUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block underline font-semibold text-white"
                    >
                      Abrir en Firebase Console
                    </a>
                  )}
                </div>
              )}

              {/* Preview + metadata row */}
              <div className="flex items-start gap-4">
                <div className="w-24 h-32 rounded-xl bg-[#09090c] border border-white/10 overflow-hidden shrink-0 flex items-center justify-center">
                  {previewLoading ? (
                    <span className="w-5 h-5 rounded-full border-2 border-[#93c5fd]/25 border-t-[#f0489e] animate-spin" />
                  ) : previewUrl ? (
                    <img
                      src={previewUrl}
                      alt={targetProject?.name || 'Vista previa'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  ) : isDrawing ? (
                    <Palette className="w-6 h-6 tiktok-keep-muted" />
                  ) : (
                    <Film className="w-6 h-6 tiktok-keep-muted" />
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-2.5">
                  <div>
                    <label
                      htmlFor="publish-project-select"
                      className="block text-xs font-medium tiktok-keep-muted mb-1.5"
                    >
                      Obra de tu estudio
                    </label>
                    <select
                      id="publish-project-select"
                      disabled={publishing}
                      value={selectedProjectId}
                      onChange={(e) => handleSelectProject(e.target.value)}
                      className="w-full bg-[#1a1a20] border border-white/12 tiktok-keep-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-[#93c5fd]/70 disabled:opacity-60"
                    >
                      {availableProjects.map((p) => {
                        const isCurrent = Boolean(currentProject && p.id === currentProject.id);
                        return (
                          <option key={p.id} value={p.id} className="bg-[#1a1a20] text-white">
                            {isCurrent ? 'Actual · ' : ''}
                            {p.name} ({p.mode === 'drawing' ? 'Dibujo' : 'Animación'})
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {targetProject && (
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tiktok-keep-muted tabular-nums">
                      <span>{isDrawing ? 'Dibujo' : 'Animación'}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {targetProject.width}×{targetProject.height}
                      </span>
                      {!isDrawing && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{targetProject.frames?.length || 1} cuadros</span>
                          <span aria-hidden="true">·</span>
                          <span>{targetProject.fps || 12} fps</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{targetProject.layers?.length || 1} capas</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Title */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="publish-title-input" className="text-xs font-medium tiktok-keep-muted">
                    Título
                  </label>
                  <span className="text-xs tiktok-keep-muted tabular-nums">
                    {title.length}/{FEED_TITLE_MAX_LENGTH}
                  </span>
                </div>
                <input
                  id="publish-title-input"
                  type="text"
                  required
                  disabled={publishing}
                  maxLength={FEED_TITLE_MAX_LENGTH}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Nombre de tu animación o dibujo"
                  className="w-full bg-[#1a1a20] border border-white/12 tiktok-keep-white placeholder:text-neutral-500 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#93c5fd]/70 disabled:opacity-60"
                />
              </div>

              {/* Description */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="publish-desc-input" className="text-xs font-medium tiktok-keep-muted">
                    Descripción
                  </label>
                  <span className="text-xs tiktok-keep-muted tabular-nums">
                    {description.length}/{FEED_DESCRIPTION_MAX_LENGTH}
                  </span>
                </div>
                <textarea
                  id="publish-desc-input"
                  rows={3}
                  disabled={publishing}
                  maxLength={FEED_DESCRIPTION_MAX_LENGTH}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Agrega una nota o etiquetas (opcional)"
                  className="w-full bg-[#1a1a20] border border-white/12 tiktok-keep-white placeholder:text-neutral-500 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#93c5fd]/70 resize-none disabled:opacity-60"
                />
              </div>

              {/* Progress indicator */}
              {publishing && progress && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs tiktok-keep-muted tabular-nums">
                    <span>{progress.label}</span>
                    <span>{progress.percent}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#93c5fd] to-[#f0489e] transition-all duration-150"
                      style={{ width: `${Math.max(8, progress.percent)}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={publishing}
                  onClick={onClose}
                  className="flex-1 h-12 rounded-xl bg-white/8 hover:bg-white/12 border border-white/10 tiktok-keep-white text-sm font-medium transition-colors disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={publishing || !title.trim() || !targetProject}
                  className="flex-[1.6] h-12 rounded-xl bg-[#c92a7e] hover:bg-[#dc398f] border border-[#93c5fd]/55 active:scale-[0.99] tiktok-keep-white text-sm font-semibold flex items-center justify-center gap-2 transition disabled:opacity-50"
                >
                  {publishing ? (
                    <span className="w-4 h-4 rounded-full border-2 border-[#93c5fd]/40 border-t-white animate-spin" />
                  ) : (
                    <>
                      <Upload className="w-4 h-4 jd-keep-sky" />
                      Publicar
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
