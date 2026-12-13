import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { User } from 'firebase/auth';
import {
  Check,
  Crown,
  Eye,
  EyeOff,
  Globe,
  ImagePlus,
  Link2,
  Loader2,
  Maximize2,
  Move,
  Palette,
  Pin,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Type,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  clampCardScale,
  clampPreviewOffset,
  CommunityInviteDraft,
  CommunityInviteRecord,
  computePinchScale,
  DEFAULT_COMMUNITY_INVITE_DRAFT,
  INVITE_BLUE_TONE_OPTIONS,
  INVITE_COLOR_PRESETS,
  INVITE_MAX_SCALE,
  INVITE_MIN_SCALE,
  INVITE_VISUAL_EFFECTS,
  InviteBorderStyle,
  InviteIconShape,
  processInviteIconFile,
  sanitizeHttpUrl,
  validateInviteDraft,
} from '../utils/communityInvites';
import {
  deleteCreatorCommunityInvite,
  saveCreatorCommunityInvite,
  subscribeCreatorCommunityInvites,
  toggleCommunityInvitePublished,
} from '../utils/communityInvitesApi';
import { isCreatorUser, isPermissionDeniedError } from '../utils/themeTokens';
import { CommunityInviteCard } from './CommunityInviteCard';

interface CreatorInviteEditorModalProps {
  open: boolean;
  user: User | null;
  onClose: () => void;
}

type EditorTab = 'content' | 'colors' | 'effects';

function toDraft(record: CommunityInviteRecord): CommunityInviteDraft {
  return {
    communityName: record.communityName,
    description: record.description,
    linkUrl: record.linkUrl,
    iconUrl: record.iconUrl,
    badgeText: record.badgeText,
    iconShape: record.iconShape,
    bgColor1: record.bgColor1,
    bgColor2: record.bgColor2,
    gradientAngle: record.gradientAngle,
    accentColor: record.accentColor,
    titleColor: record.titleColor,
    textColor: record.textColor,
    buttonBlueTone: record.buttonBlueTone,
    visualEffect: record.visualEffect,
    effectIntensity: record.effectIntensity,
    borderStyle: record.borderStyle,
    borderRadius: record.borderRadius,
    glassBlur: record.glassBlur,
    shadowGlow: record.shadowGlow,
    cardScale: record.cardScale,
    previewOffsetX: record.previewOffsetX,
    previewOffsetY: record.previewOffsetY,
    showFloatingBanner: record.showFloatingBanner,
    published: record.published,
  };
}

export const CreatorInviteEditorModal: React.FC<CreatorInviteEditorModalProps> = ({
  open,
  user,
  onClose,
}) => {
  const isCreator = isCreatorUser(user);
  const [invites, setInvites] = useState<CommunityInviteRecord[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<CommunityInviteDraft>(DEFAULT_COMMUNITY_INVITE_DRAFT);
  const [activeTab, setActiveTab] = useState<EditorTab>('content');
  const [saving, setSaving] = useState(false);
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const iconInputRef = useRef<HTMLInputElement | null>(null);
  const initializedSelectionRef = useRef(false);

  // Two-finger pinch & drag gesture state
  const stageRef = useRef<HTMLDivElement | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragStartRef = useRef<{
    startX: number;
    startY: number;
    baseOffsetX: number;
    baseOffsetY: number;
  } | null>(null);
  const pinchStartRef = useRef<{
    initialDistance: number;
    initialScale: number;
    lastMidX: number;
    lastMidY: number;
  } | null>(null);
  const latestDraftRef = useRef(draft);
  latestDraftRef.current = draft;

  useEffect(() => {
    if (!open || !isCreator || !user) return;
    setLoadingList(true);
    const unsub = subscribeCreatorCommunityInvites(
      user,
      (list) => {
        setInvites(list);
        setLoadingList(false);
        if (!initializedSelectionRef.current && list.length > 0) {
          initializedSelectionRef.current = true;
          setSelectedId(list[0].id);
          setDraft(toDraft(list[0]));
        }
      },
      (errMsg, denied) => {
        setLoadingList(false);
        setFeedback({
          type: 'error',
          text: denied
            ? 'Publica firestore.rules actualizadas para habilitar las tarjetas de invitación.'
            : errMsg,
        });
      }
    );
    return unsub;
  }, [open, isCreator, user]);

  useEffect(() => {
    if (!open) {
      initializedSelectionRef.current = false;
      pointersRef.current.clear();
      dragStartRef.current = null;
      pinchStartRef.current = null;
    }
  }, [open]);

  if (!open || !isCreator || !user || typeof document === 'undefined') {
    return null;
  }

  const showStatus = (type: 'ok' | 'error', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  const updateDraft = (patch: Partial<CommunityInviteDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleSelectInvite = (inv: CommunityInviteRecord) => {
    setSelectedId(inv.id);
    setDraft(toDraft(inv));
    setFeedback(null);
  };

  const handleNewInvite = () => {
    setSelectedId(null);
    setDraft({ ...DEFAULT_COMMUNITY_INVITE_DRAFT });
    setFeedback(null);
  };

  const handleIconFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingIcon(true);
    try {
      const compressed = await processInviteIconFile(file);
      updateDraft({ iconUrl: compressed });
      showStatus('ok', 'Imagen de icono cargada y optimizada para todos los usuarios.');
    } catch (err: unknown) {
      showStatus(
        'error',
        err instanceof Error ? err.message : 'No se pudo procesar la imagen del icono.'
      );
    } finally {
      setUploadingIcon(false);
    }
  };

  const handleSave = async (publishTarget: boolean) => {
    const nextDraft = { ...draft, published: publishTarget };
    const check = validateInviteDraft(nextDraft);
    if (check.ok === false) {
      showStatus('error', check.message);
      return;
    }

    setSaving(true);
    try {
      const savedId = await saveCreatorCommunityInvite(user, check.clean, selectedId);
      setSelectedId(savedId);
      setDraft(check.clean);
      showStatus(
        'ok',
        publishTarget
          ? 'Tarjeta publicada: todos los usuarios en el servidor ya pueden verla.'
          : 'Borrador guardado en tu panel de creador.'
      );
    } catch (err: unknown) {
      showStatus(
        'error',
        isPermissionDeniedError(err)
          ? 'Permiso denegado en Firestore. Verifica que las reglas estén actualizadas.'
          : err instanceof Error
            ? err.message
            : 'No se pudo guardar la tarjeta.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSelected = async () => {
    if (!selectedId) {
      handleNewInvite();
      return;
    }
    setSaving(true);
    try {
      await deleteCreatorCommunityInvite(user, selectedId);
      setSelectedId(null);
      setDraft({ ...DEFAULT_COMMUNITY_INVITE_DRAFT });
      showStatus('ok', 'Tarjeta eliminada del servidor.');
    } catch (err: unknown) {
      showStatus(
        'error',
        err instanceof Error ? err.message : 'No se pudo eliminar la tarjeta.'
      );
    } finally {
      setSaving(false);
    }
  };

  // Pointer gesture handlers (1-finger drag + 2-finger pinch resize)
  const syncGestureBaseline = () => {
    const pts = Array.from(pointersRef.current.values());
    if (pts.length === 1) {
      pinchStartRef.current = null;
      dragStartRef.current = {
        startX: pts[0].x,
        startY: pts[0].y,
        baseOffsetX: latestDraftRef.current.previewOffsetX,
        baseOffsetY: latestDraftRef.current.previewOffsetY,
      };
    } else if (pts.length >= 2) {
      dragStartRef.current = null;
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchStartRef.current = {
        initialDistance: Math.max(12, dist),
        initialScale: latestDraftRef.current.cardScale,
        lastMidX: (pts[0].x + pts[1].x) / 2,
        lastMidY: (pts[0].y + pts[1].y) / 2,
      };
    } else {
      dragStartRef.current = null;
      pinchStartRef.current = null;
    }
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unsupported
    }
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    syncGestureBaseline();
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = Array.from(pointersRef.current.values());

    if (pts.length >= 2 && pinchStartRef.current) {
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const dxMid = midX - pinchStartRef.current.lastMidX;
      const dyMid = midY - pinchStartRef.current.lastMidY;
      pinchStartRef.current.lastMidX = midX;
      pinchStartRef.current.lastMidY = midY;

      const nextScale = computePinchScale(
        pinchStartRef.current.initialScale,
        pinchStartRef.current.initialDistance,
        dist
      );

      setDraft((prev) => ({
        ...prev,
        cardScale: nextScale,
        previewOffsetX: clampPreviewOffset(prev.previewOffsetX + dxMid),
        previewOffsetY: clampPreviewOffset(prev.previewOffsetY + dyMid),
      }));
      return;
    }

    if (pts.length === 1 && dragStartRef.current) {
      const dx = pts[0].x - dragStartRef.current.startX;
      const dy = pts[0].y - dragStartRef.current.startY;
      const baseX = dragStartRef.current.baseOffsetX;
      const baseY = dragStartRef.current.baseOffsetY;
      setDraft((prev) => ({
        ...prev,
        previewOffsetX: clampPreviewOffset(baseX + dx),
        previewOffsetY: clampPreviewOffset(baseY + dy),
      }));
    }
  };

  const handleStagePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
    syncGestureBaseline();
  };

  const handleStageWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const delta = e.deltaY < 0 ? 0.06 : -0.06;
    updateDraft({ cardScale: clampCardScale(draft.cardScale + delta) });
  };

  const linkValid = Boolean(sanitizeHttpUrl(draft.linkUrl));

  return createPortal(
    <div
      onClick={onClose}
      onWheel={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[115] bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Editor Exclusivo de Tarjetas de Invitación"
        className="frosted-matte border border-amber-400/45 rounded-3xl w-full max-w-6xl h-[92dvh] flex flex-col shadow-2xl overflow-hidden"
      >
        {/* Top Modal Header */}
        <header className="px-4 sm:px-6 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-300/50 text-amber-300 flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white truncate">
                Editor de Tarjetas de Invitación
              </h2>
              <p className="text-[11px] text-amber-200/85 truncate">
                Exclusivo Creador · Personaliza colores, efectos, enlace, icono y posición en pantalla
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave(false)}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-neutral-100 flex items-center gap-1.5 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Borrador</span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave(true)}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 border border-blue-400/60 text-xs font-bold text-white flex items-center gap-1.5 shadow-lg shadow-blue-600/35 disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
              <span>{selectedId ? 'Actualizar en Servidor' : 'Publicar en Servidor'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar editor de tarjetas"
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-neutral-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Feedback banner */}
        {feedback && (
          <div
            className={`px-4 py-2 text-xs font-medium flex items-center justify-between gap-2 border-b shrink-0 ${
              feedback.type === 'ok'
                ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-100'
                : 'bg-rose-950/90 border-rose-500/40 text-rose-100'
            }`}
          >
            <span>{feedback.text}</span>
            <button type="button" onClick={() => setFeedback(null)} className="p-0.5 hover:bg-white/10 rounded">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Saved Invites Selector Strip */}
        <div className="px-4 sm:px-6 py-2 border-b border-white/10 bg-black/30 flex items-center gap-2 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={handleNewInvite}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 border shrink-0 transition-colors ${
              selectedId === null
                ? 'bg-amber-400 text-neutral-950 border-amber-200'
                : 'bg-white/10 text-neutral-200 border-white/15 hover:bg-white/15'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nueva Tarjeta</span>
          </button>

          {loadingList && (
            <span className="text-[11px] text-neutral-400 px-2">Cargando tarjetas...</span>
          )}

          {invites.map((inv) => {
            const active = selectedId === inv.id;
            return (
              <div
                key={inv.id}
                className={`flex items-center gap-1 rounded-lg border pl-2.5 pr-1 py-1 shrink-0 transition-colors ${
                  active
                    ? 'bg-blue-600/25 border-blue-400/70 text-white'
                    : 'bg-white/5 border-white/10 text-neutral-300 hover:border-white/25'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectInvite(inv)}
                  className="text-[11px] font-semibold flex items-center gap-1.5 max-w-[160px]"
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      inv.published ? 'bg-emerald-400' : 'bg-neutral-500'
                    }`}
                    title={inv.published ? 'Visible en el servidor' : 'Borrador oculto'}
                  />
                  <span className="truncate">{inv.communityName}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void toggleCommunityInvitePublished(user, inv, !inv.published)}
                  title={inv.published ? 'Ocultar del servidor' : 'Publicar en el servidor'}
                  className="p-1 rounded hover:bg-white/10 text-neutral-300"
                >
                  {inv.published ? <Eye className="w-3 h-3 text-emerald-300" /> : <EyeOff className="w-3 h-3" />}
                </button>
              </div>
            );
          })}

          {selectedId && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleDeleteSelected()}
              className="ml-auto px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 text-[11px] font-semibold flex items-center gap-1 shrink-0"
            >
              <Trash2 className="w-3 h-3" />
              <span>Eliminar</span>
            </button>
          )}
        </div>

        {/* Main Workspace: Controls Left + Interactive Live Stage Right */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
          {/* Left Controls Column */}
          <div className="w-full lg:w-[410px] border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col min-h-0 max-h-[44dvh] lg:max-h-none shrink-0">
            {/* Control Sub-Tabs */}
            <div className="p-3 pb-2 border-b border-white/10 grid grid-cols-3 gap-1.5 shrink-0">
              {[
                { id: 'content' as const, label: 'Contenido', icon: Type },
                { id: 'colors' as const, label: 'Colores', icon: Palette },
                { id: 'effects' as const, label: 'Efectos', icon: Sparkles },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors ${
                      active
                        ? 'bg-blue-600/30 border-blue-400/70 text-white'
                        : 'bg-black/30 border-white/10 text-neutral-300 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Scrollable Controls Body */}
            <div className="p-4 space-y-4 touch-scroll-y flex-1 min-h-0">
              {activeTab === 'content' && (
                <>
                  {/* Community Name */}
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-neutral-200">
                      Nombre de la comunidad
                    </span>
                    <input
                      type="text"
                      maxLength={80}
                      value={draft.communityName}
                      onChange={(e) => updateDraft({ communityName: e.target.value })}
                      placeholder="Ej. Kamraland Army"
                      className="w-full bg-neutral-950 border border-white/15 focus:border-blue-400 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
                    />
                  </label>

                  {/* Optional Badge */}
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-neutral-200">
                      Etiqueta superior (opcional)
                    </span>
                    <input
                      type="text"
                      maxLength={40}
                      value={draft.badgeText}
                      onChange={(e) => updateDraft({ badgeText: e.target.value })}
                      placeholder="Ej. Comunidad Oficial · Discord"
                      className="w-full bg-neutral-950 border border-white/15 focus:border-blue-400 rounded-xl px-3.5 py-2 text-xs text-white outline-none"
                    />
                  </label>

                  {/* Description */}
                  <label className="block space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-neutral-200">
                      <span>Descripción</span>
                      <span className="text-[10px] font-mono text-neutral-400">
                        {draft.description.length}/320
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      maxLength={320}
                      value={draft.description}
                      onChange={(e) => updateDraft({ description: e.target.value })}
                      placeholder="Describe tu comunidad, eventos, sorteos de tokens..."
                      className="w-full bg-neutral-950 border border-white/15 focus:border-blue-400 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none resize-none leading-relaxed"
                    />
                  </label>

                  {/* Link URL */}
                  <label className="block space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-neutral-200 flex items-center gap-1.5">
                        <Link2 className="w-3.5 h-3.5 text-blue-400" />
                        Enlace del botón azul &ldquo;Abrir&rdquo;
                      </span>
                      <span
                        className={`text-[10px] font-bold ${
                          linkValid ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {linkValid ? 'Enlace válido' : 'URL requerida'}
                      </span>
                    </div>
                    <input
                      type="url"
                      maxLength={400}
                      value={draft.linkUrl}
                      onChange={(e) => updateDraft({ linkUrl: e.target.value })}
                      placeholder="https://discord.gg/..."
                      className="w-full bg-neutral-950 border border-white/15 focus:border-blue-400 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white outline-none"
                    />
                  </label>

                  {/* Icon Image Upload / URL + Shape */}
                  <div className="rounded-2xl border border-white/15 bg-black/35 p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-neutral-200">
                        Imagen de icono
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          ref={iconInputRef}
                          type="file"
                          accept="image/*"
                          onChange={(e) => void handleIconFileUpload(e)}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={uploadingIcon}
                          onClick={() => iconInputRef.current?.click()}
                          className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold flex items-center gap-1"
                        >
                          {uploadingIcon ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <ImagePlus className="w-3 h-3" />
                          )}
                          <span>Subir Imagen</span>
                        </button>
                        {draft.iconUrl && (
                          <button
                            type="button"
                            onClick={() => updateDraft({ iconUrl: '' })}
                            className="p-1.5 rounded-lg bg-white/10 hover:bg-rose-500/30 text-neutral-300 hover:text-rose-200"
                            title="Quitar icono"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <input
                      type="text"
                      value={draft.iconUrl.startsWith('data:image/') ? '' : draft.iconUrl}
                      onChange={(e) => updateDraft({ iconUrl: e.target.value })}
                      placeholder={
                        draft.iconUrl.startsWith('data:image/')
                          ? 'Imagen cargada desde tu dispositivo'
                          : 'O pega una URL de imagen (https://...)'
                      }
                      className="w-full bg-neutral-950 border border-white/10 focus:border-blue-400 rounded-lg px-3 py-1.5 text-[11px] text-neutral-200 placeholder:text-neutral-500 outline-none"
                    />

                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-neutral-400 shrink-0">Forma:</span>
                      {(
                        [
                          { id: 'rounded', label: 'Redondeado' },
                          { id: 'circle', label: 'Circular' },
                          { id: 'square', label: 'Cuadrado' },
                        ] as Array<{ id: InviteIconShape; label: string }>
                      ).map((shape) => (
                        <button
                          key={shape.id}
                          type="button"
                          onClick={() => updateDraft({ iconShape: shape.id })}
                          className={`flex-1 py-1 rounded-lg text-[10px] font-semibold border ${
                            draft.iconShape === shape.id
                              ? 'bg-blue-600/30 border-blue-400/70 text-white'
                              : 'bg-neutral-900 border-white/10 text-neutral-400 hover:text-white'
                          }`}
                        >
                          {shape.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'colors' && (
                <>
                  {/* Quick Color Presets */}
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-neutral-200 block">
                      Paletas Rápidas
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {INVITE_COLOR_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            updateDraft({
                              bgColor1: preset.bgColor1,
                              bgColor2: preset.bgColor2,
                              gradientAngle: preset.gradientAngle,
                              accentColor: preset.accentColor,
                              titleColor: preset.titleColor,
                              textColor: preset.textColor,
                              visualEffect: preset.visualEffect,
                              borderStyle: preset.borderStyle,
                            })
                          }
                          className="p-2 rounded-xl border border-white/15 hover:border-white/35 text-left flex items-center gap-2 bg-black/35"
                        >
                          <span
                            className="w-6 h-6 rounded-lg border shrink-0"
                            style={{
                              backgroundImage: `linear-gradient(${preset.gradientAngle}deg, ${preset.bgColor1}, ${preset.bgColor2})`,
                              borderColor: preset.accentColor,
                            }}
                          />
                          <span className="text-[11px] font-semibold text-white truncate">
                            {preset.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Individual Color Pickers */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      { key: 'bgColor1' as const, label: 'Fondo 1' },
                      { key: 'bgColor2' as const, label: 'Fondo 2' },
                      { key: 'accentColor' as const, label: 'Acento / Borde' },
                      { key: 'titleColor' as const, label: 'Título' },
                      { key: 'textColor' as const, label: 'Descripción' },
                    ].map((item) => (
                      <label
                        key={item.key}
                        className="rounded-xl border border-white/10 bg-black/35 p-2 flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-neutral-200 truncate">
                            {item.label}
                          </div>
                          <div className="text-[10px] font-mono text-neutral-400 uppercase">
                            {draft[item.key]}
                          </div>
                        </div>
                        <input
                          type="color"
                          value={draft[item.key]}
                          onChange={(e) => updateDraft({ [item.key]: e.target.value })}
                          className="w-8 h-8 rounded-lg bg-transparent border-0 cursor-pointer shrink-0"
                        />
                      </label>
                    ))}
                  </div>

                  {/* Gradient Angle */}
                  <label className="block space-y-1">
                    <div className="flex items-center justify-between text-xs text-neutral-300">
                      <span>Ángulo del gradiente</span>
                      <span className="font-mono tabular-nums">{draft.gradientAngle}°</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      value={draft.gradientAngle}
                      onChange={(e) => updateDraft({ gradientAngle: Number(e.target.value) })}
                      className="w-full studio-slider"
                    />
                  </label>

                  {/* Mandatory Blue Button Tone */}
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-neutral-200 block">
                      Tono azul del botón &ldquo;Abrir&rdquo;
                    </span>
                    <div className="grid grid-cols-5 gap-1.5">
                      {INVITE_BLUE_TONE_OPTIONS.map((tone) => {
                        const selected = draft.buttonBlueTone === tone.id;
                        return (
                          <button
                            key={tone.id}
                            type="button"
                            onClick={() => updateDraft({ buttonBlueTone: tone.id })}
                            title={tone.label}
                            className={`h-10 rounded-xl border flex items-center justify-center transition-transform ${
                              selected ? 'scale-105 border-white ring-2 ring-white/40' : 'border-white/20'
                            }`}
                            style={{ backgroundImage: tone.gradient }}
                          >
                            {selected && <Check className="w-4 h-4 text-white" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'effects' && (
                <>
                  {/* Visual Effects Grid */}
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-neutral-200 block">
                      Efecto visual animado
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {INVITE_VISUAL_EFFECTS.map((fx) => {
                        const selected = draft.visualEffect === fx.id;
                        return (
                          <button
                            key={fx.id}
                            type="button"
                            onClick={() => updateDraft({ visualEffect: fx.id })}
                            className={`p-2 rounded-xl border text-left transition-colors ${
                              selected
                                ? 'bg-blue-600/25 border-blue-400/75 text-white'
                                : 'bg-black/35 border-white/10 text-neutral-300 hover:border-white/25'
                            }`}
                          >
                            <div className="text-[11px] font-bold truncate">{fx.label}</div>
                            <div className="text-[10px] text-neutral-400 truncate">{fx.hint}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Effect Sliders */}
                  <div className="space-y-3">
                    <label className="block space-y-1">
                      <div className="flex items-center justify-between text-xs text-neutral-300">
                        <span>Intensidad del efecto</span>
                        <span className="font-mono tabular-nums">
                          {Math.round(draft.effectIntensity * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(draft.effectIntensity * 100)}
                        onChange={(e) =>
                          updateDraft({ effectIntensity: Number(e.target.value) / 100 })
                        }
                        className="w-full studio-slider"
                      />
                    </label>

                    <label className="block space-y-1">
                      <div className="flex items-center justify-between text-xs text-neutral-300">
                        <span>Resplandor exterior</span>
                        <span className="font-mono tabular-nums">
                          {Math.round(draft.shadowGlow * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(draft.shadowGlow * 100)}
                        onChange={(e) => updateDraft({ shadowGlow: Number(e.target.value) / 100 })}
                        className="w-full studio-slider"
                      />
                    </label>

                    <label className="block space-y-1">
                      <div className="flex items-center justify-between text-xs text-neutral-300">
                        <span>Difuminado Glass</span>
                        <span className="font-mono tabular-nums">{draft.glassBlur} px</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={32}
                        value={draft.glassBlur}
                        onChange={(e) => updateDraft({ glassBlur: Number(e.target.value) })}
                        className="w-full studio-slider"
                      />
                    </label>

                    <label className="block space-y-1">
                      <div className="flex items-center justify-between text-xs text-neutral-300">
                        <span>Redondez de esquinas</span>
                        <span className="font-mono tabular-nums">{draft.borderRadius} px</span>
                      </div>
                      <input
                        type="range"
                        min={8}
                        max={40}
                        value={draft.borderRadius}
                        onChange={(e) => updateDraft({ borderRadius: Number(e.target.value) })}
                        className="w-full studio-slider"
                      />
                    </label>
                  </div>

                  {/* Border Style */}
                  <div className="space-y-1.5">
                    <span className="text-xs font-semibold text-neutral-200 block">
                      Estilo de borde
                    </span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(
                        [
                          { id: 'neon', label: 'Neón' },
                          { id: 'solid', label: 'Sólido' },
                          { id: 'double', label: 'Doble' },
                          { id: 'glass', label: 'Cristal' },
                        ] as Array<{ id: InviteBorderStyle; label: string }>
                      ).map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => updateDraft({ borderStyle: b.id })}
                          className={`py-1.5 rounded-lg text-[11px] font-semibold border ${
                            draft.borderStyle === b.id
                              ? 'bg-blue-600/30 border-blue-400/70 text-white'
                              : 'bg-neutral-900 border-white/10 text-neutral-400 hover:text-white'
                          }`}
                        >
                          {b.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Server Visibility Options */}
                  <div className="rounded-2xl border border-white/15 bg-black/35 p-3 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => updateDraft({ showFloatingBanner: !draft.showFloatingBanner })}
                      className="w-full flex items-center justify-between gap-2 text-left"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                          <Pin className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                          <span>Mostrar también flotante en pantalla</span>
                        </div>
                        <div className="text-[10px] text-neutral-400">
                          Usa la posición y el tamaño que ajustaste en la vista previa
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold border shrink-0 ${
                          draft.showFloatingBanner
                            ? 'bg-blue-500/25 border-blue-400/60 text-blue-200'
                            : 'bg-neutral-900 border-white/10 text-neutral-400'
                        }`}
                      >
                        {draft.showFloatingBanner ? 'Activo' : 'No'}
                      </span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Right Live Interactive Preview Stage (Drag + 2-Finger Pinch Scale) */}
          <div className="flex-1 min-h-0 flex flex-col bg-neutral-950/85 relative overflow-hidden">
            {/* Gesture HUD Bar */}
            <div className="px-4 py-2.5 border-b border-white/10 bg-black/45 flex flex-wrap items-center justify-between gap-2 z-20 shrink-0">
              <div className="flex items-center gap-2 text-[11px] text-neutral-200">
                <Move className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span className="font-medium">
                  Vista previa interactiva: arrastra para mover y pellizca con 2 dedos para cambiar tamaño
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateDraft({ cardScale: clampCardScale(draft.cardScale - 0.1) })}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                  title="Reducir tamaño"
                  aria-label="Reducir tamaño de la tarjeta"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>

                <input
                  type="range"
                  min={Math.round(INVITE_MIN_SCALE * 100)}
                  max={Math.round(INVITE_MAX_SCALE * 100)}
                  value={Math.round(draft.cardScale * 100)}
                  onChange={(e) => updateDraft({ cardScale: clampCardScale(Number(e.target.value) / 100) })}
                  aria-label="Tamaño de la tarjeta"
                  className="w-24 studio-slider"
                />

                <button
                  type="button"
                  onClick={() => updateDraft({ cardScale: clampCardScale(draft.cardScale + 0.1) })}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                  title="Aumentar tamaño"
                  aria-label="Aumentar tamaño de la tarjeta"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>

                <span className="text-[11px] font-mono tabular-nums text-sky-200 px-1.5">
                  {Math.round(draft.cardScale * 100)}%
                </span>

                <button
                  type="button"
                  onClick={() =>
                    updateDraft({
                      cardScale: 1,
                      previewOffsetX: 0,
                      previewOffsetY: 0,
                    })
                  }
                  className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-neutral-200 flex items-center gap-1"
                  title="Centrar tarjeta y restablecer tamaño al 100%"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Centrar</span>
                </button>
              </div>
            </div>

            {/* Interactive Touch/Drag/Pinch Viewport */}
            <div
              ref={stageRef}
              onPointerDown={handleStagePointerDown}
              onPointerMove={handleStagePointerMove}
              onPointerUp={handleStagePointerUpOrCancel}
              onPointerCancel={handleStagePointerUpOrCancel}
              onWheel={handleStageWheel}
              className="flex-1 min-h-0 relative flex items-center justify-center p-6 overflow-hidden touch-none select-none cursor-grab active:cursor-grabbing"
              style={{
                backgroundImage:
                  'radial-gradient(circle at center, rgba(37, 99, 235, 0.14) 0%, transparent 62%), linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)',
                backgroundSize: '100% 100%, 28px 28px, 28px 28px',
              }}
            >
              {/* Transform Container controlled by drag & 2-finger pinch */}
              <div
                className="w-full max-w-[440px] origin-center will-change-transform"
                style={{
                  transform: `translate3d(${draft.previewOffsetX}px, ${draft.previewOffsetY}px, 0) scale(${draft.cardScale})`,
                }}
              >
                <CommunityInviteCard
                  invite={draft}
                  previewInteractive
                />
              </div>

              {/* Subtle bottom corner coordinate indicator */}
              <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-black/60 border border-white/10 text-[10px] font-mono text-neutral-300 pointer-events-none flex items-center gap-2">
                <Maximize2 className="w-3 h-3 text-blue-400" />
                <span>
                  Tamaño: {Math.round(draft.cardScale * 100)}% · Posición: {draft.previewOffsetX},{' '}
                  {draft.previewOffsetY}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
