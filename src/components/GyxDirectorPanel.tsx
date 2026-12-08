/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Brain,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  Film,
  GripHorizontal,
  Layers,
  Loader2,
  Minimize2,
  Play,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { useScreenAdapter } from '../hooks/useScreenAdapter';
import { apiUrl } from '../utils/apiBase';
import {
  DEFAULT_GYX_DIRECTOR_SETTINGS,
  extractCanvasSpatialDigest,
  GYX_AI_ICON_SRC,
  GyxAnimationPrinciple,
  GyxApplyScope,
  GyxArtStyle,
  GyxCognitionDepth,
  GyxDetailLevel,
  GyxDirectionPlan,
  GyxDirectorMessage,
  GyxDirectorMode,
  GyxDirectorSettings,
  GyxFocusRegion,
  GyxLayerTarget,
  GyxMotionCurve,
  GyxTargetFps,
  GyxTargetFrameCount,
  GyxTriToggle,
  normalizeGyxMergeMode,
} from '../utils/gyxDirector';
import { Project } from '../types/animation';

interface GyxDirectorPanelProps {
  open: boolean;
  onClose: () => void;
  project: Project;
  currentFrameIndex: number;
  activeLayerId?: string;
  getCanvasPreviewDataUrl: () => string | null;
  onApplyPlan: (
    plan: GyxDirectionPlan,
    settings?: GyxDirectorSettings
  ) => {
    createdFramesCount: number;
    createdElementsCount: number;
    createdNodesCount: number;
    createdCameraKeysCount: number;
  };
  onPlayAnimation: () => void;
}

const MODE_OPTIONS: { id: GyxDirectorMode; label: string; hint: string }[] = [
  { id: 'produce', label: 'Producir Escena', hint: 'Crea capas, dibujos animados, cámara y FX' },
  { id: 'continue', label: 'Continuar', hint: 'Continúa la animación desde el estado actual' },
  { id: 'camera_timing', label: 'Cámara y Ritmo', hint: 'Dirige planos, FPS, zooms y sacudidas' },
  { id: 'fx_color', label: 'Color y Luz FX', hint: 'Añade nodos Glow/Bloom/Tone e iluminación' },
  { id: 'critique', label: 'Analizar Lienzo', hint: 'Revisa tu dibujo actual y sugiere mejoras' },
];

const QUICK_DIRECTIVES: { label: string; mode: GyxDirectorMode; text: string }[] = [
  {
    label: 'Salto con anticipación',
    mode: 'produce',
    text: 'Produce una animación fluida de una criatura estilizada haciendo anticipación, salto parabólico y squash & stretch al aterrizar.',
  },
  {
    label: 'Energía y aura FX',
    mode: 'fx_color',
    text: 'Añade una explosión de líneas de velocidad, partículas de energía en color-art y nodos Glow y Bloom cinematográficos alrededor del centro.',
  },
  {
    label: 'Cámara dramática',
    mode: 'camera_timing',
    text: 'Dirige un acercamiento dramático de cámara con ligera rotación e impacto con shake en el punto medio.',
  },
  {
    label: 'Revisar escena actual',
    mode: 'critique',
    text: 'Observa mi fotograma actual y dame notas de dirección profesional sobre silueta, peso, ritmo y cómo mejorar la escena.',
  },
];

const FRAME_OPTIONS: GyxTargetFrameCount[] = ['auto', 4, 6, 8, 12, 16];
const FPS_OPTIONS: GyxTargetFps[] = ['auto', 8, 12, 16, 24];

const ART_STYLE_OPTIONS: { id: GyxArtStyle; label: string }[] = [
  { id: 'balanced', label: 'Equilibrado' },
  { id: 'sketch', label: 'Boceto' },
  { id: 'ink_sakuga', label: 'Tinta Sakuga' },
  { id: 'vector_geo', label: 'Geométrico' },
];

const DETAIL_OPTIONS: { id: GyxDetailLevel; label: string }[] = [
  { id: 'simple', label: 'Simple' },
  { id: 'medium', label: 'Medio' },
  { id: 'detailed', label: 'Detallado' },
];

const REGION_OPTIONS: { id: GyxFocusRegion; label: string }[] = [
  { id: 'full', label: 'Completo' },
  { id: 'center', label: 'Centro' },
  { id: 'closeup', label: 'Primer Plano' },
  { id: 'background', label: 'Fondo' },
  { id: 'ground_stage', label: 'Con Suelo' },
];

const TRI_OPTIONS: { id: GyxTriToggle; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'yes', label: 'Sí' },
  { id: 'no', label: 'No' },
];

const COGNITION_OPTIONS: { id: GyxCognitionDepth; label: string }[] = [
  { id: 'fast', label: 'Rápida' },
  { id: 'deep', label: 'Profunda' },
  { id: 'director_pro', label: 'Cine Pro 2x' },
];

const MOTION_CURVE_OPTIONS: { id: GyxMotionCurve; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'linear', label: 'Lineal' },
  { id: 'ease_in_out', label: 'Ease I/O' },
  { id: 'anticipate_snap', label: 'Anticip.' },
  { id: 'elastic_bounce', label: 'Rebote' },
  { id: 'float_wave', label: 'Ondular' },
];

const PRINCIPLE_OPTIONS: { id: GyxAnimationPrinciple; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'squash_stretch', label: 'Squash' },
  { id: 'arcs_followthrough', label: 'Arcos' },
  { id: 'smear_impact', label: 'Smear FX' },
  { id: 'silhouette_pose', label: 'Silueta' },
];

export const GyxDirectorPanel: React.FC<GyxDirectorPanelProps> = ({
  open,
  onClose,
  project,
  currentFrameIndex,
  activeLayerId,
  getCanvasPreviewDataUrl,
  onApplyPlan,
  onPlayAnimation,
}) => {
  const screen = useScreenAdapter();
  const [minimized, setMinimized] = useState(false);
  const [precisionOpen, setPrecisionOpen] = useState(false);
  const [settings, setSettings] = useState<GyxDirectorSettings>(DEFAULT_GYX_DIRECTOR_SETTINGS);
  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    if (typeof window === 'undefined') return { x: 24, y: 76 };
    const w = Math.min(400, window.innerWidth - 20);
    return {
      x: Math.max(10, window.innerWidth - w - 16),
      y: 72,
    };
  });
  const dragCleanupRef = useRef<(() => void) | null>(null);

  const [mode, setMode] = useState<GyxDirectorMode>('produce');
  const [input, setInput] = useState('');
  const [includeCanvasVision, setIncludeCanvasVision] = useState(true);
  const [autoApply, setAutoApply] = useState(true);
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<GyxDirectorMessage[]>([
    {
      id: 'gyx-welcome',
      role: 'assistant',
      text: 'Soy Gyx Ai, tu directora de animación. Usa los "Ajustes de precisión" para fijar fotogramas exactos, FPS, capa, encuadre, estilo y FX antes de enviarme tu orden.',
      timestamp: Date.now(),
    },
  ]);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const activeLayerName = useMemo(() => {
    const found =
      project.layers.find((l) => l.id === activeLayerId) ||
      project.layers[project.layers.length - 1] ||
      project.layers[0];
    return found?.name || 'Capa 1';
  }, [project.layers, activeLayerId]);

  const hasCustomPrecision = useMemo(
    () => JSON.stringify(settings) !== JSON.stringify(DEFAULT_GYX_DIRECTOR_SETTINGS),
    [settings]
  );

  const [expandedCognitiveIds, setExpandedCognitiveIds] = useState<Record<string, boolean>>({});

  const precisionBadgeSummary = useMemo(() => {
    const tags: string[] = [];
    if (settings.cognitionDepth === 'director_pro') tags.push('Cine Pro 2x');
    else if (settings.cognitionDepth === 'fast') tags.push('Rápida');
    if (settings.targetFrameCount !== 'auto') tags.push(`${settings.targetFrameCount}f`);
    if (settings.targetFps !== 'auto') tags.push(`${settings.targetFps}fps`);
    if (settings.motionCurve !== 'auto') {
      tags.push(MOTION_CURVE_OPTIONS.find((c) => c.id === settings.motionCurve)?.label || '');
    }
    if (settings.animationPrinciple !== 'auto') {
      tags.push(PRINCIPLE_OPTIONS.find((p) => p.id === settings.animationPrinciple)?.label || '');
    }
    if (settings.applyScope === 'from_current') tags.push(`F${currentFrameIndex + 1}+`);
    else if (settings.applyScope === 'replace_active') tags.push('Reemplazar');
    else if (settings.applyScope === 'append') tags.push('Añadir');
    if (settings.layerTarget === 'active_only') tags.push('Capa activa');
    if (settings.artStyle !== 'balanced') {
      tags.push(ART_STYLE_OPTIONS.find((s) => s.id === settings.artStyle)?.label || '');
    }
    if (settings.focusRegion !== 'full') {
      tags.push(REGION_OPTIONS.find((r) => r.id === settings.focusRegion)?.label || '');
    }
    if (settings.includeCamera === 'yes') tags.push('Cam');
    if (settings.includeCamera === 'no') tags.push('Sin Cam');
    if (settings.includeFx === 'yes') tags.push('FX');
    if (settings.includeFx === 'no') tags.push('Sin FX');
    return tags.filter(Boolean).slice(0, 4).join(' · ');
  }, [settings, currentFrameIndex]);

  useEffect(() => {
    if (open && !minimized) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, minimized]);

  useEffect(() => {
    const panelW = minimized ? 228 : Math.min(400, screen.width - 16);
    setPos((prev) => ({
      x: Math.max(8, Math.min(Math.max(8, screen.width - panelW - 8), prev.x)),
      y: Math.max(8, Math.min(Math.max(8, screen.visualHeight - 72), prev.y)),
    }));
  }, [minimized, screen.width, screen.visualHeight]);

  useEffect(() => {
    return () => {
      dragCleanupRef.current?.();
    };
  }, []);

  if (!open) return null;

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    e.stopPropagation();

    dragCleanupRef.current?.();

    const startX = e.clientX;
    const startY = e.clientY;
    const origX = pos.x;
    const origY = pos.y;
    const panelW = minimized ? 228 : Math.min(400, window.innerWidth - 16);

    const onMove = (me: PointerEvent) => {
      const nx = Math.max(8, Math.min(window.innerWidth - panelW - 8, origX + (me.clientX - startX)));
      const ny = Math.max(8, Math.min(window.innerHeight - 72, origY + (me.clientY - startY)));
      setPos({ x: nx, y: ny });
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      dragCleanupRef.current = null;
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    dragCleanupRef.current = onUp;
  };

  const handleSendDirective = async (overrideText?: string, overrideMode?: GyxDirectorMode) => {
    const directive = (overrideText ?? input).trim();
    const targetMode = overrideMode ?? mode;
    if (!directive || loading) return;

    if (!overrideText) setInput('');
    if (overrideMode) setMode(overrideMode);

    const userMsg: GyxDirectorMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: directive,
      mode: targetMode,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    const controller = new AbortController();
    const settingsSnapshot: GyxDirectorSettings = { ...settings };
    const timeoutMs = settingsSnapshot.cognitionDepth === 'director_pro' ? 75000 : 52000;
    const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

    try {
      const canvasPreviewBase64 = includeCanvasVision ? getCanvasPreviewDataUrl() : null;
      const spatialDigest = extractCanvasSpatialDigest(project, currentFrameIndex, activeLayerId);
      const paletteHints = (project.dynamicSwatches || [])
        .map((s) => s.color)
        .filter((c) => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c));

      const res = await fetch(apiUrl('/api/gyx/direct'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          instruction: directive,
          mode: targetMode,
          directorSettings: settingsSnapshot,
          spatialDigest,
          activeLayerName,
          paletteHints,
          canvasPreviewBase64,
          history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          projectSummary: {
            width: project.width,
            height: project.height,
            fps: project.fps,
            frameCount: project.frames.length,
            currentFrameIndex,
            layers: project.layers.map((l) => ({ name: l.name, zDepth: l.zDepth ?? 0 })),
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Gyx Ai no pudo responder.');
      }

      const plan = data as GyxDirectionPlan;
      let wasApplied = false;
      let summaryNote = '';

      const hasActionableOutput =
        (Array.isArray(plan.frames) && plan.frames.some((f) => Array.isArray(f.elements) && f.elements.length > 0)) ||
        (Array.isArray(plan.cameraKeyframes) && plan.cameraKeyframes.length > 0) ||
        (Array.isArray(plan.compositorNodes) && plan.compositorNodes.length > 0);

      if (autoApply && (normalizeGyxMergeMode(plan.mergeMode) !== 'none' || hasActionableOutput)) {
        const stats = onApplyPlan(plan, settingsSnapshot);
        wasApplied =
          stats.createdElementsCount > 0 ||
          stats.createdCameraKeysCount > 0 ||
          stats.createdNodesCount > 0;
        const parts: string[] = [];
        if (stats.createdFramesCount > 0) parts.push(`${stats.createdFramesCount} fot.`);
        if (stats.createdElementsCount > 0) parts.push(`${stats.createdElementsCount} trazos`);
        if (stats.createdCameraKeysCount > 0) parts.push(`${stats.createdCameraKeysCount} planos cámara`);
        if (stats.createdNodesCount > 0) parts.push(`${stats.createdNodesCount} nodos FX`);
        if (parts.length > 0) {
          summaryNote = `Aplicado al lienzo: ${parts.join(' · ')}`;
        } else if (targetMode !== 'critique') {
          summaryNote = 'No se detectaron trazos nuevos en la respuesta; intenta detallar la escena.';
        }
      }

      const aiMsg: GyxDirectorMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: summaryNote ? `${plan.reply}\n\n(${summaryNote})` : plan.reply,
        mode: targetMode,
        plan,
        applied: wasApplied,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      const errMsg =
        err?.name === 'AbortError'
          ? 'La solicitud a Gyx Ai tardó demasiado. Intenta de nuevo con una orden más concisa.'
          : err?.message || 'Error al conectar con Gyx Ai.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'error',
          text: errMsg,
          timestamp: Date.now(),
        },
      ]);
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  const handleManualApply = (msgId: string, plan: GyxDirectionPlan) => {
    const stats = onApplyPlan(plan, settings);
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? {
              ...m,
              applied:
                stats.createdElementsCount > 0 ||
                stats.createdCameraKeysCount > 0 ||
                stats.createdNodesCount > 0 ||
                m.applied,
            }
          : m
      )
    );
  };

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      style={{
        left: `${pos.x}px`,
        top: `${pos.y}px`,
        width: minimized ? 228 : 'min(400px, calc(100vw - 16px))',
      }}
      className="fixed z-50 max-h-[calc(var(--app-vh,100dvh)-16px)] frosted-matte border border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col studio-fade-in"
    >
      {/* DRAGGABLE HEADER */}
      <div
        onPointerDown={handleHeaderPointerDown}
        style={{ touchAction: 'none' }}
        className="px-3 py-2.5 frosted-matte-subtle border-b border-white/10 flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing select-none shrink-0"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-black/80 border border-white/20 overflow-hidden shrink-0 shadow">
            <img
              src={GYX_AI_ICON_SRC}
              alt="Gyx Ai"
              className="w-full h-full object-cover"
              draggable={false}
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-white tracking-tight truncate">
                Gyx Ai
              </span>
              <span className="text-[9px] uppercase font-mono px-1.5 py-0.5 rounded bg-white/10 text-neutral-200 border border-white/15">
                Directora
              </span>
            </div>
            {!minimized && (
              <p className="text-[10px] text-neutral-300/80 truncate flex items-center gap-1">
                <GripHorizontal className="w-3 h-3 shrink-0" /> Arrastra para mover
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {!minimized && (
            <button
              type="button"
              onClick={() => setMessages((prev) => prev.slice(0, 1))}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-neutral-300 hover:text-white studio-interactive"
              title="Limpiar historial"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setMinimized((m) => !m)}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-neutral-200 studio-interactive"
            title={minimized ? 'Expandir panel de Gyx Ai' : 'Minimizar para que no estorbe'}
          >
            {minimized ? <ChevronUp className="w-4 h-4" /> : <Minimize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-neutral-200 studio-interactive"
            title="Ocultar Gyx Ai"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {!minimized && (
        <>
          {/* DIRECTOR MODE & PRECISION SETTINGS TOGGLE */}
          <div className="px-3 py-2 border-b border-white/10 bg-black/20 space-y-2 shrink-0">
            <div className="flex items-center gap-1 touch-scroll-x pb-0.5">
              {MODE_OPTIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  title={m.hint}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap border studio-interactive ${
                    mode === m.id
                      ? 'bg-neutral-600/80 text-white border-white/30'
                      : 'bg-black/30 text-neutral-300 border-white/10 hover:bg-white/10'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-1.5 text-[10px]">
              <button
                type="button"
                onClick={() => setIncludeCanvasVision((v) => !v)}
                className={`px-2 py-1 rounded-lg border flex items-center gap-1 studio-interactive ${
                  includeCanvasVision
                    ? 'bg-white/10 text-neutral-100 border-white/20'
                    : 'bg-black/30 text-neutral-400 border-white/10'
                }`}
                title="Permite que Gyx Ai observe el fotograma actual antes de dirigir"
              >
                <Eye className="w-3 h-3" />
                {includeCanvasVision ? 'Ve lienzo: ON' : 'Ve lienzo: OFF'}
              </button>
              <button
                type="button"
                onClick={() => setAutoApply((v) => !v)}
                className={`px-2 py-1 rounded-lg border flex items-center gap-1 studio-interactive ${
                  autoApply
                    ? 'bg-white/10 text-neutral-100 border-white/20'
                    : 'bg-black/30 text-neutral-400 border-white/10'
                }`}
                title="Aplica automáticamente capas, fotogramas, cámara y FX al estudio"
              >
                <Wand2 className="w-3 h-3" />
                {autoApply ? 'Auto: ON' : 'Auto: OFF'}
              </button>
              <button
                type="button"
                onClick={() => setPrecisionOpen((o) => !o)}
                className={`px-2 py-1 rounded-lg border flex items-center gap-1 studio-interactive ${
                  precisionOpen || hasCustomPrecision
                    ? 'bg-neutral-200 text-neutral-950 border-white font-semibold'
                    : 'bg-black/30 text-neutral-300 border-white/15 hover:bg-white/10'
                }`}
                title="Configurar fotogramas exactos, FPS, capa, encuadre, estilo y FX"
              >
                <SlidersHorizontal className="w-3 h-3" />
                <span>Precisión</span>
                {precisionOpen ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </button>
            </div>

            {!precisionOpen && precisionBadgeSummary && (
              <div className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-white/5 border border-white/10 text-[10px] text-neutral-200">
                <span className="truncate font-mono">{precisionBadgeSummary}</span>
                <button
                  type="button"
                  onClick={() => setSettings(DEFAULT_GYX_DIRECTOR_SETTINGS)}
                  className="text-neutral-400 hover:text-white shrink-0"
                  title="Restablecer ajustes de precisión"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* COLLAPSIBLE PRECISION CONTROLS DRAWER */}
            {precisionOpen && (
              <div className="p-2.5 rounded-xl bg-black/35 border border-white/12 space-y-2.5 max-h-[34vh] touch-scroll-y text-[10px]">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white uppercase tracking-wider text-[9px]">
                    Ajustes de Precisión
                  </span>
                  {hasCustomPrecision && (
                    <button
                      type="button"
                      onClick={() => setSettings(DEFAULT_GYX_DIRECTOR_SETTINGS)}
                      className="text-[10px] text-neutral-300 hover:text-white flex items-center gap-1 bg-white/10 px-1.5 py-0.5 rounded"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      Restablecer
                    </button>
                  )}
                </div>

                {/* Frame Count */}
                <div className="space-y-1">
                  <span className="text-neutral-300 font-semibold block">
                    Fotogramas a generar
                  </span>
                  <div className="grid grid-cols-6 gap-1">
                    {FRAME_OPTIONS.map((fOpt) => (
                      <button
                        key={String(fOpt)}
                        type="button"
                        onClick={() =>
                          setSettings((s) => ({ ...s, targetFrameCount: fOpt }))
                        }
                        className={`py-1 rounded-md border font-mono ${
                          settings.targetFrameCount === fOpt
                            ? 'bg-neutral-200 text-neutral-950 border-white font-bold'
                            : 'bg-black/30 text-neutral-300 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {fOpt === 'auto' ? 'Auto' : fOpt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Target FPS */}
                <div className="space-y-1">
                  <span className="text-neutral-300 font-semibold block">
                    Velocidad (FPS)
                  </span>
                  <div className="grid grid-cols-5 gap-1">
                    {FPS_OPTIONS.map((fpsOpt) => (
                      <button
                        key={String(fpsOpt)}
                        type="button"
                        onClick={() => setSettings((s) => ({ ...s, targetFps: fpsOpt }))}
                        className={`py-1 rounded-md border font-mono ${
                          settings.targetFps === fpsOpt
                            ? 'bg-neutral-200 text-neutral-950 border-white font-bold'
                            : 'bg-black/30 text-neutral-300 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {fpsOpt === 'auto' ? 'Auto' : fpsOpt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Apply Scope */}
                <div className="space-y-1">
                  <span className="text-neutral-300 font-semibold block">
                    Cómo aplicar al lienzo
                  </span>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        { id: 'auto', label: 'Auto' },
                        { id: 'replace_active', label: 'Reemplazar' },
                        { id: 'append', label: 'Añadir' },
                        { id: 'from_current', label: `Desde F${currentFrameIndex + 1}` },
                      ] as { id: GyxApplyScope; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSettings((s) => ({ ...s, applyScope: opt.id }))}
                        className={`py-1 px-1 rounded-md border truncate ${
                          settings.applyScope === opt.id
                            ? 'bg-neutral-200 text-neutral-950 border-white font-bold'
                            : 'bg-black/30 text-neutral-300 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Layer Strategy */}
                <div className="space-y-1">
                  <span className="text-neutral-300 font-semibold block">
                    Capa destino ({activeLayerName})
                  </span>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'auto', label: 'Automático' },
                        { id: 'active_only', label: 'Solo capa activa' },
                        { id: 'separate_line_color', label: 'Línea + Color' },
                      ] as { id: GyxLayerTarget; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSettings((s) => ({ ...s, layerTarget: opt.id }))}
                        className={`py-1 px-1 rounded-md border truncate ${
                          settings.layerTarget === opt.id
                            ? 'bg-neutral-200 text-neutral-950 border-white font-bold'
                            : 'bg-black/30 text-neutral-300 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Art Style */}
                <div className="space-y-1">
                  <span className="text-neutral-300 font-semibold block">
                    Estilo de trazo
                  </span>
                  <div className="grid grid-cols-4 gap-1">
                    {ART_STYLE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSettings((s) => ({ ...s, artStyle: opt.id }))}
                        className={`py-1 px-1 rounded-md border truncate ${
                          settings.artStyle === opt.id
                            ? 'bg-neutral-200 text-neutral-950 border-white font-bold'
                            : 'bg-black/30 text-neutral-300 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Detail Level */}
                <div className="space-y-1">
                  <span className="text-neutral-300 font-semibold block">
                    Nivel de detalle
                  </span>
                  <div className="grid grid-cols-3 gap-1">
                    {DETAIL_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSettings((s) => ({ ...s, detailLevel: opt.id }))}
                        className={`py-1 px-1 rounded-md border ${
                          settings.detailLevel === opt.id
                            ? 'bg-neutral-200 text-neutral-950 border-white font-bold'
                            : 'bg-black/30 text-neutral-300 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Focus Region */}
                <div className="space-y-1">
                  <span className="text-neutral-300 font-semibold block">
                    Encuadre y zona del lienzo
                  </span>
                  <div className="grid grid-cols-5 gap-1">
                    {REGION_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSettings((s) => ({ ...s, focusRegion: opt.id }))}
                        className={`py-1 px-1 rounded-md border truncate ${
                          settings.focusRegion === opt.id
                            ? 'bg-neutral-200 text-neutral-950 border-white font-bold'
                            : 'bg-black/30 text-neutral-300 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Cognition Depth */}
                <div className="space-y-1">
                  <span className="text-neutral-300 font-semibold flex items-center gap-1">
                    <Brain className="w-3 h-3" /> Nivel Cognitivo de Gyx Ai
                  </span>
                  <div className="grid grid-cols-3 gap-1">
                    {COGNITION_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSettings((s) => ({ ...s, cognitionDepth: opt.id }))}
                        className={`py-1 px-1 rounded-md border truncate ${
                          settings.cognitionDepth === opt.id
                            ? 'bg-neutral-200 text-neutral-950 border-white font-bold'
                            : 'bg-black/30 text-neutral-300 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Motion Physics Curve */}
                <div className="space-y-1">
                  <span className="text-neutral-300 font-semibold block">
                    Curva Física de Movimiento
                  </span>
                  <div className="grid grid-cols-3 gap-1">
                    {MOTION_CURVE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSettings((s) => ({ ...s, motionCurve: opt.id }))}
                        className={`py-1 px-1 rounded-md border truncate ${
                          settings.motionCurve === opt.id
                            ? 'bg-neutral-200 text-neutral-950 border-white font-bold'
                            : 'bg-black/30 text-neutral-300 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Animation Principle */}
                <div className="space-y-1">
                  <span className="text-neutral-300 font-semibold block">
                    Principio de Animación Clave
                  </span>
                  <div className="grid grid-cols-5 gap-1">
                    {PRINCIPLE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSettings((s) => ({ ...s, animationPrinciple: opt.id }))}
                        className={`py-1 px-0.5 rounded-md border truncate ${
                          settings.animationPrinciple === opt.id
                            ? 'bg-neutral-200 text-neutral-950 border-white font-bold'
                            : 'bg-black/30 text-neutral-300 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Camera & FX Toggles */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <span className="text-neutral-300 font-semibold block">Cámara 2D</span>
                    <div className="grid grid-cols-3 gap-1">
                      {TRI_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setSettings((s) => ({ ...s, includeCamera: opt.id }))
                          }
                          className={`py-1 rounded-md border ${
                            settings.includeCamera === opt.id
                              ? 'bg-neutral-200 text-neutral-950 border-white font-bold'
                              : 'bg-black/30 text-neutral-300 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-neutral-300 font-semibold block">Nodos FX</span>
                    <div className="grid grid-cols-3 gap-1">
                      {TRI_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSettings((s) => ({ ...s, includeFx: opt.id }))}
                          className={`py-1 rounded-md border ${
                            settings.includeFx === opt.id
                              ? 'bg-neutral-200 text-neutral-950 border-white font-bold'
                              : 'bg-black/30 text-neutral-300 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Auto Repair Geometry & Preserve Palette Toggles */}
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((s) => ({ ...s, autoRepairGeometry: !s.autoRepairGeometry }))
                    }
                    className={`w-full py-1.5 px-2 rounded-lg border flex items-center justify-between ${
                      settings.autoRepairGeometry
                        ? 'bg-white/15 border-white/35 text-white font-semibold'
                        : 'bg-black/25 border-white/10 text-neutral-300'
                    }`}
                  >
                    <span>Auto-reparar geometría e intercalado</span>
                    <span className="font-mono">
                      {settings.autoRepairGeometry ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setSettings((s) => ({ ...s, preservePalette: !s.preservePalette }))
                    }
                    className={`w-full py-1.5 px-2 rounded-lg border flex items-center justify-between ${
                      settings.preservePalette
                        ? 'bg-white/15 border-white/35 text-white font-semibold'
                        : 'bg-black/25 border-white/10 text-neutral-300'
                    }`}
                  >
                    <span>Usar paleta de colores actual del proyecto</span>
                    <span className="font-mono">
                      {settings.preservePalette ? 'ON' : 'OFF'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* PRODUCTION LOG / CHAT */}
          <div className="p-3 space-y-2.5 flex-1 min-h-[130px] max-h-[38vh] touch-scroll-y bg-black/15">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-2xl p-2.5 text-xs space-y-2 ${
                  m.role === 'user'
                    ? 'bg-white/12 text-neutral-100 ml-6 border border-white/15'
                    : m.role === 'error'
                    ? 'bg-black/45 text-neutral-300 border border-white/20'
                    : 'bg-black/35 text-neutral-200 mr-3 border border-white/10'
                }`}
              >
                <div className="whitespace-pre-wrap leading-relaxed">{m.text}</div>

                {m.plan && (
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-white truncate">
                        {m.plan.sceneTitle}
                      </span>
                      <div className="flex items-center gap-1 text-[10px] font-mono text-neutral-300 shrink-0">
                        {typeof m.plan.recommendedFps === 'number' && (
                          <span>{m.plan.recommendedFps}fps</span>
                        )}
                        {m.plan.frames && m.plan.frames.length > 0 && (
                          <span className="flex items-center gap-0.5">
                            <Film className="w-3 h-3" /> {m.plan.frames.length}f
                          </span>
                        )}
                        {m.plan.cameraKeyframes && m.plan.cameraKeyframes.length > 0 && (
                          <span className="flex items-center gap-0.5">
                            <Camera className="w-3 h-3" /> {m.plan.cameraKeyframes.length}
                          </span>
                        )}
                        {m.plan.compositorNodes && m.plan.compositorNodes.length > 0 && (
                          <span className="flex items-center gap-0.5">
                            <Sparkles className="w-3 h-3" /> {m.plan.compositorNodes.length}
                          </span>
                        )}
                      </div>
                    </div>

                    {m.plan.cognitiveAnalysis && (
                      <div className="rounded-xl bg-black/30 border border-white/10 overflow-hidden">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCognitiveIds((prev) => ({
                              ...prev,
                              [m.id]: !prev[m.id],
                            }))
                          }
                          className="w-full px-2.5 py-1.5 flex items-center justify-between text-[10px] font-semibold text-neutral-200 hover:bg-white/5"
                        >
                          <span className="flex items-center gap-1.5">
                            <Brain className="w-3 h-3 text-neutral-300" />
                            Razonamiento Cognitivo
                          </span>
                          {expandedCognitiveIds[m.id] ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )}
                        </button>
                        {expandedCognitiveIds[m.id] && (
                          <div className="px-2.5 pb-2 pt-1 border-t border-white/10 space-y-1 text-[10px] text-neutral-300 leading-snug">
                            <p>
                              <strong className="text-neutral-100">Intención:</strong>{' '}
                              {m.plan.cognitiveAnalysis.sceneIntent}
                            </p>
                            <p>
                              <strong className="text-neutral-100">Física & Arco:</strong>{' '}
                              {m.plan.cognitiveAnalysis.motionPhysicsArc}
                            </p>
                            <p>
                              <strong className="text-neutral-100">Silueta:</strong>{' '}
                              {m.plan.cognitiveAnalysis.silhouetteCheck}
                            </p>
                            <p>
                              <strong className="text-neutral-100">Timing:</strong>{' '}
                              {m.plan.cognitiveAnalysis.timingBreakdown}
                            </p>
                            <p>
                              <strong className="text-neutral-100">Anclaje:</strong>{' '}
                              {m.plan.cognitiveAnalysis.spatialAnchorSummary}
                            </p>
                            <p>
                              <strong className="text-neutral-100">Luz:</strong>{' '}
                              {m.plan.cognitiveAnalysis.lightingMood}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {m.plan.directorNotes && m.plan.directorNotes.length > 0 && (
                      <ul className="space-y-1 text-[11px] text-neutral-300">
                        {m.plan.directorNotes.map((note, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <span className="text-neutral-400 font-mono">•</span>
                            <span>{note}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => handleManualApply(m.id, m.plan!)}
                        className="flex-1 py-1.5 px-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold flex items-center justify-center gap-1 border border-white/15 studio-interactive"
                      >
                        {m.applied ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> Re-aplicar al Lienzo
                          </>
                        ) : (
                          <>
                            <Layers className="w-3.5 h-3.5" /> Producir en Lienzo
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={onPlayAnimation}
                        className="py-1.5 px-2.5 rounded-xl bg-black/35 hover:bg-white/15 text-neutral-200 text-[11px] font-semibold flex items-center gap-1 border border-white/10 studio-interactive"
                        title="Reproducir animación"
                      >
                        <Play className="w-3.5 h-3.5" /> Ver
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="bg-black/40 border border-white/15 rounded-2xl p-3 flex items-center gap-2 text-xs text-neutral-200">
                <Loader2 className="w-4 h-4 animate-spin text-neutral-300 shrink-0" />
                <span>
                  {settings.cognitionDepth === 'director_pro'
                    ? 'Gyx Ai está ejecutando doble pasada cognitiva Cine Pro...'
                    : 'Gyx Ai está razonando y dirigiendo la escena...'}
                </span>
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>

          {/* QUICK DIRECTIVE CHIPS */}
          <div className="px-3 py-1.5 border-t border-white/10 flex items-center gap-1.5 touch-scroll-x bg-black/20 shrink-0">
            {QUICK_DIRECTIVES.map((q) => (
              <button
                key={q.label}
                type="button"
                disabled={loading}
                onClick={() => handleSendDirective(q.text, q.mode)}
                className="px-2 py-1 rounded-lg bg-white/8 hover:bg-white/18 text-neutral-200 text-[10px] font-semibold whitespace-nowrap border border-white/12 studio-interactive disabled:opacity-40"
              >
                {q.label}
              </button>
            ))}
          </div>

          {/* INPUT BAR */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendDirective();
            }}
            className="p-2.5 border-t border-white/10 bg-black/25 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Dirige a Gyx Ai (ej: personaje corriendo, cámara lenta, luz)..."
              disabled={loading}
              className="flex-1 bg-black/40 border border-white/15 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-400 outline-none focus:border-white/40"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 flex items-center justify-center shrink-0 disabled:opacity-40 studio-interactive"
              title="Enviar orden a Gyx Ai"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </form>
        </>
      )}
    </div>
  );
};
