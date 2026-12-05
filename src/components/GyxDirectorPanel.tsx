/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronUp,
  Eye,
  Film,
  GripHorizontal,
  Layers,
  Loader2,
  Minimize2,
  Play,
  Send,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import {
  GYX_AI_ICON_SRC,
  GyxDirectionPlan,
  GyxDirectorMessage,
  GyxDirectorMode,
  normalizeGyxMergeMode,
} from '../utils/gyxDirector';
import { Project } from '../types/animation';

interface GyxDirectorPanelProps {
  open: boolean;
  onClose: () => void;
  project: Project;
  currentFrameIndex: number;
  getCanvasPreviewDataUrl: () => string | null;
  onApplyPlan: (plan: GyxDirectionPlan) => {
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
    text: 'Produce una animación fluida de 8 fotogramas de una criatura estilizada haciendo anticipación, salto parabólico, squash & stretch al aterrizar y cámara dinámica.',
  },
  {
    label: 'Energía y aura FX',
    mode: 'fx_color',
    text: 'Añade una explosión de líneas de velocidad, partículas de energía en color-art y nodos Glow y Bloom cinematográficos alrededor del centro.',
  },
  {
    label: 'Cámara dramática',
    mode: 'camera_timing',
    text: 'Dirige un acercamiento dramático de cámara con ligera rotación, impacto con shake en el punto medio y ajusta el ritmo a 16 FPS.',
  },
  {
    label: 'Revisar escena actual',
    mode: 'critique',
    text: 'Observa mi fotograma actual y dame notas de dirección profesional sobre silueta, peso, ritmo y cómo mejorar la escena.',
  },
];

export const GyxDirectorPanel: React.FC<GyxDirectorPanelProps> = ({
  open,
  onClose,
  project,
  currentFrameIndex,
  getCanvasPreviewDataUrl,
  onApplyPlan,
  onPlayAnimation,
}) => {
  const [minimized, setMinimized] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    if (typeof window === 'undefined') return { x: 24, y: 76 };
    const w = Math.min(390, window.innerWidth - 20);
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
      text: 'Soy Gyx Ai, tu directora de animación. Indícame qué escena quieres producir, continuar o dirigir (capas, cámara, ritmo o efectos) y la construiré directamente en tu estudio.',
      timestamp: Date.now(),
    },
  ]);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open && !minimized) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, minimized]);

  useEffect(() => {
    const clampOnResize = () => {
      const panelW = minimized ? 228 : Math.min(390, window.innerWidth - 16);
      setPos((prev) => ({
        x: Math.max(8, Math.min(window.innerWidth - panelW - 8, prev.x)),
        y: Math.max(8, Math.min(window.innerHeight - 72, prev.y)),
      }));
    };
    window.addEventListener('resize', clampOnResize);
    return () => {
      window.removeEventListener('resize', clampOnResize);
      dragCleanupRef.current?.();
    };
  }, [minimized]);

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
    const panelW = minimized ? 228 : Math.min(390, window.innerWidth - 16);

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
    const timeoutId = window.setTimeout(() => controller.abort(), 50000);

    try {
      const canvasPreviewBase64 = includeCanvasVision ? getCanvasPreviewDataUrl() : null;
      const res = await fetch('/api/gyx/direct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          instruction: directive,
          mode: targetMode,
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
        const stats = onApplyPlan(plan);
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
    const stats = onApplyPlan(plan);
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
        width: minimized ? 228 : 'min(390px, calc(100vw - 16px))',
      }}
      className="fixed z-50 max-h-[calc(100dvh-16px)] frosted-matte border border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col studio-fade-in"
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
          {/* DIRECTOR MODE SELECTOR */}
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

            <div className="flex items-center justify-between gap-2 text-[10px]">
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
                {includeCanvasVision ? 'Ve el lienzo: ON' : 'Ve el lienzo: OFF'}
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
                {autoApply ? 'Auto-producir: ON' : 'Auto-producir: OFF'}
              </button>
            </div>
          </div>

          {/* PRODUCTION LOG / CHAT */}
          <div className="p-3 space-y-2.5 flex-1 min-h-[140px] max-h-[44vh] touch-scroll-y bg-black/15">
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
                <span>Gyx Ai está dirigiendo y produciendo la escena...</span>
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
