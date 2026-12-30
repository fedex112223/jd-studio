import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  ArrowLeftRight,
  Gauge,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Sliders,
  Sparkles,
  Timer,
  Waves,
  X,
} from 'lucide-react';
import { Frame, Project, SpeedCurvePresetId } from '../types/animation';
import { evaluateCameraAtFrame } from '../utils/audioSync';
import { renderCompositeCanvas } from '../utils/canvasRenderer';
import {
  MAX_FRAME_EXPOSURE,
  MAX_FRAME_SPEED,
  MIN_FRAME_EXPOSURE,
  MIN_FRAME_SPEED,
  SPEED_CURVE_PRESETS,
  applySpeedCurvePresetToFrames,
  clampFrameExposure,
  clampGlobalSpeedMultiplier,
  computeTimelineTiming,
  exposureToSpeed,
  reverseFrameExposures,
  scaleFramesToTargetDuration,
  smoothFrameExposures,
  speedToExposure,
} from '../utils/speedTiming';
import { EditableNumericBadge } from './EditableNumericBadge';

interface AnimationSpeedEditorModalProps {
  open: boolean;
  onClose: () => void;
  project: Project;
  currentFrameIndex: number;
  onSelectFrame: (idx: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  isLooping: boolean;
  onToggleLoop: () => void;
  playbackSpeed: number;
  onChangePlaybackSpeed: (speed: number) => void;
  onChangeFps: (fps: number) => void;
  onUpdateProjectSpeed: (patch: {
    frames?: Frame[];
    fps?: number;
    playbackSpeedMultiplier?: number;
    speedCurvePreset?: SpeedCurvePresetId;
  }) => void;
}

type SpeedEditorTab = 'curve' | 'frames';

const SVG_W = 760;
const SVG_H = 228;
const PAD_L = 48;
const PAD_R = 20;
const PAD_T = 22;
const PAD_B = 28;
const PLOT_W = SVG_W - PAD_L - PAD_R;
const PLOT_H = SVG_H - PAD_T - PAD_B;

// Logarithmic vertical mapping so 0.2x..1.0x..4.0x feels balanced & 1.0x sits cleanly near center
function speedToPlotY(speed: number): number {
  const clamped = Math.max(MIN_FRAME_SPEED, Math.min(MAX_FRAME_SPEED, speed));
  const minLog = Math.log2(MIN_FRAME_SPEED);
  const maxLog = Math.log2(MAX_FRAME_SPEED);
  const norm = (Math.log2(clamped) - minLog) / (maxLog - minLog);
  return PAD_T + PLOT_H * (1 - norm);
}

function plotYToSpeed(y: number): number {
  const norm = Math.max(0, Math.min(1, 1 - (y - PAD_T) / PLOT_H));
  const minLog = Math.log2(MIN_FRAME_SPEED);
  const maxLog = Math.log2(MAX_FRAME_SPEED);
  const raw = Math.pow(2, minLog + norm * (maxLog - minLog));
  return Math.round(Math.max(MIN_FRAME_SPEED, Math.min(MAX_FRAME_SPEED, raw)) * 20) / 20;
}

function frameIndexToPlotX(index: number, count: number): number {
  if (count <= 1) return PAD_L + PLOT_W / 2;
  return PAD_L + (index / (count - 1)) * PLOT_W;
}

function buildCatmullRomPath(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  if (pts.length === 2) {
    return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} L ${pts[1].x.toFixed(1)} ${pts[1].y.toFixed(1)}`;
  }
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export const AnimationSpeedEditorModal: React.FC<AnimationSpeedEditorModalProps> = ({
  open,
  onClose,
  project,
  currentFrameIndex,
  onSelectFrame,
  isPlaying,
  onTogglePlay,
  isLooping,
  onToggleLoop,
  playbackSpeed,
  onChangePlaybackSpeed,
  onChangeFps,
  onUpdateProjectSpeed,
}) => {
  const [activeTab, setActiveTab] = useState<SpeedEditorTab>('curve');
  const [curveIntensity, setCurveIntensity] = useState<number>(1.0);
  const [targetDurationDraft, setTargetDurationDraft] = useState<number>(2.0);
  const [hoveredFrameIdx, setHoveredFrameIdx] = useState<number | null>(null);
  const [isPaintingCurve, setIsPaintingCurve] = useState<boolean>(false);

  const backdropPointerDownRef = useRef(false);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const draftFramesRef = useRef<Frame[] | null>(null);
  const [draftFrames, setDraftFrames] = useState<Frame[] | null>(null);
  const lastPaintedIdxRef = useRef<number | null>(null);
  const lastPaintedSpeedRef = useRef<number | null>(null);

  const activeFrames = draftFrames ?? project.frames;
  const safeSelectedIdx = Math.max(0, Math.min(activeFrames.length - 1, currentFrameIndex));

  const timing = useMemo(
    () => computeTimelineTiming(activeFrames, project.fps, playbackSpeed),
    [activeFrames, project.fps, playbackSpeed]
  );

  const hasCustomTiming = useMemo(
    () =>
      Math.abs(playbackSpeed - 1) > 0.01 ||
      activeFrames.some((f) => Math.abs(clampFrameExposure(f.exposure) - 1) > 0.01),
    [activeFrames, playbackSpeed]
  );

  useEffect(() => {
    if (open) {
      setDraftFrames(null);
      draftFramesRef.current = null;
      setTargetDurationDraft(
        Math.max(0.2, Math.round(timing.totalDurationSec * 10) / 10)
      );
    }
  }, [open, project.id]);

  // Render live mini preview canvas matching exact composite + camera state
  useEffect(() => {
    if (!open) return;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const previewW = canvas.width;
    const previewH = canvas.height;
    ctx.clearRect(0, 0, previewW, previewH);
    ctx.save();
    const scale = Math.min(
      previewW / Math.max(1, project.width),
      previewH / Math.max(1, project.height)
    );
    const drawW = project.width * scale;
    const drawH = project.height * scale;
    const offX = (previewW - drawW) / 2;
    const offY = (previewH - drawH) / 2;
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, previewW, previewH);
    ctx.translate(offX, offY);
    ctx.scale(scale, scale);

    const cam =
      project.cameraEnabled && project.cameraKeyframes && project.cameraKeyframes.length > 0
        ? evaluateCameraAtFrame(project, safeSelectedIdx)
        : null;

    renderCompositeCanvas(ctx, project.width, project.height, {
      paperColor: project.paperColor,
      paperCheckerboard: project.paperCheckerboard || project.paperColor === 'transparent',
      layers: project.layers,
      frames: activeFrames,
      currentFrameIndex: safeSelectedIdx,
      onionSkin: false,
      showGrid: false,
      cameraTransform: cam,
      compositorNodes: project.compositorNodes,
      multiplaneCamera: project.multiplaneCamera,
      dynamicBackground: project.dynamicBackground,
      liveTimeSec: timing.frameStartTimesSec[safeSelectedIdx] ?? 0,
      liveFast: true,
    });
    ctx.restore();
  }, [
    open,
    activeFrames,
    safeSelectedIdx,
    project.width,
    project.height,
    project.paperColor,
    project.paperCheckerboard,
    project.layers,
    project.cameraEnabled,
    project.cameraKeyframes,
    project.compositorNodes,
    project.multiplaneCamera,
    project.dynamicBackground,
    timing.frameStartTimesSec,
  ]);

  // Close cleanly on Escape
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const applyDraftPaintFromPointer = useCallback(
    (clientX: number, clientY: number, isStart: boolean) => {
      const svg = svgRef.current;
      if (!svg || activeFrames.length === 0) return;
      const rect = svg.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const svgX = ((clientX - rect.left) / rect.width) * SVG_W;
      const svgY = ((clientY - rect.top) / rect.height) * SVG_H;

      const normX = Math.max(0, Math.min(1, (svgX - PAD_L) / PLOT_W));
      const frameIdx =
        activeFrames.length <= 1
          ? 0
          : Math.max(0, Math.min(activeFrames.length - 1, Math.round(normX * (activeFrames.length - 1))));
      const nextSpeed = plotYToSpeed(svgY);

      setHoveredFrameIdx(frameIdx);
      onSelectFrame(frameIdx);

      const baseList = draftFramesRef.current ?? project.frames;
      const nextList = baseList.map((f) => ({ ...f }));

      // Interpolate smoothly across skipped frames when dragging quickly
      const prevIdx = isStart ? frameIdx : lastPaintedIdxRef.current ?? frameIdx;
      const prevSpeed = isStart ? nextSpeed : lastPaintedSpeedRef.current ?? nextSpeed;
      const lo = Math.min(prevIdx, frameIdx);
      const hi = Math.max(prevIdx, frameIdx);

      for (let i = lo; i <= hi; i++) {
        const span = hi - lo;
        const frac = span === 0 ? 1 : prevIdx <= frameIdx ? (i - lo) / span : (hi - i) / span;
        const interpSpeed = prevSpeed + (nextSpeed - prevSpeed) * frac;
        const exp = speedToExposure(interpSpeed);
        if (Math.abs(exp - 1) < 0.015) {
          delete nextList[i].exposure;
        } else {
          nextList[i].exposure = exp;
        }
      }

      lastPaintedIdxRef.current = frameIdx;
      lastPaintedSpeedRef.current = nextSpeed;
      draftFramesRef.current = nextList;
      setDraftFrames(nextList);
    },
    [activeFrames.length, onSelectFrame, project.frames]
  );

  const commitPaintedCurve = useCallback(() => {
    setIsPaintingCurve(false);
    lastPaintedIdxRef.current = null;
    lastPaintedSpeedRef.current = null;
    const painted = draftFramesRef.current;
    if (painted) {
      draftFramesRef.current = null;
      setDraftFrames(null);
      onUpdateProjectSpeed({
        frames: painted,
        speedCurvePreset: 'custom',
      });
    }
  }, [onUpdateProjectSpeed]);

  if (!open || typeof document === 'undefined') return null;

  const selectedFrame = activeFrames[safeSelectedIdx];
  const selectedExposure = clampFrameExposure(selectedFrame?.exposure);
  const selectedFrameSpeed = exposureToSpeed(selectedExposure);
  const selectedFrameDurationMs = Math.round(
    (timing.frameDurationsSec[safeSelectedIdx] ?? 1 / Math.max(1, project.fps)) * 1000
  );

  const curvePoints = activeFrames.map((f, idx) => {
    const sp = exposureToSpeed(f.exposure);
    return {
      idx,
      speed: sp,
      exposure: clampFrameExposure(f.exposure),
      x: frameIndexToPlotX(idx, activeFrames.length),
      y: speedToPlotY(sp),
    };
  });

  const curvePath = buildCatmullRomPath(curvePoints);
  const baselineY = speedToPlotY(1.0);
  const areaPath =
    curvePoints.length > 0
      ? `${curvePath} L ${curvePoints[curvePoints.length - 1].x.toFixed(1)} ${(PAD_T + PLOT_H).toFixed(1)} L ${curvePoints[0].x.toFixed(1)} ${(PAD_T + PLOT_H).toFixed(1)} Z`
      : '';

  const inspectIdx = hoveredFrameIdx ?? safeSelectedIdx;
  const inspectPt = curvePoints[inspectIdx] ?? curvePoints[0];

  const handleSetSingleFrameExposure = (nextExpRaw: number) => {
    const nextExp = Math.round(clampFrameExposure(nextExpRaw) * 100) / 100;
    const nextFrames = activeFrames.map((f, idx) => {
      if (idx !== safeSelectedIdx) return f;
      if (Math.abs(nextExp - 1) < 0.015) {
        const clean = { ...f };
        delete clean.exposure;
        return clean;
      }
      return { ...f, exposure: nextExp };
    });
    onUpdateProjectSpeed({
      frames: nextFrames,
      speedCurvePreset: 'custom',
    });
  };

  const handleApplyPreset = (presetId: Exclude<SpeedCurvePresetId, 'custom'>) => {
    const nextFrames = applySpeedCurvePresetToFrames(
      activeFrames,
      presetId,
      curveIntensity
    );
    onUpdateProjectSpeed({
      frames: nextFrames,
      speedCurvePreset: presetId,
    });
  };

  const handleResetAllTiming = () => {
    const resetFrames = activeFrames.map((f) => {
      const clean = { ...f };
      delete clean.exposure;
      return clean;
    });
    onChangePlaybackSpeed(1);
    onUpdateProjectSpeed({
      frames: resetFrames,
      playbackSpeedMultiplier: 1,
      speedCurvePreset: 'constant',
    });
  };

  const speedGridTicks = [4, 2, 1, 0.5, 0.25];

  return createPortal(
    <div
      onPointerDown={(e) => {
        backdropPointerDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdropPointerDownRef.current && e.target === e.currentTarget) {
          onClose();
        }
        backdropPointerDownRef.current = false;
      }}
      onWheel={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[75] bg-black/70 backdrop-blur-md flex items-center justify-center p-2 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
        className="frosted-matte border border-white/15 rounded-3xl w-full max-w-4xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden studio-modal-content"
      >
        {/* TOP STUDIO HEADER */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0 bg-neutral-950/60">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/35 text-amber-300 flex items-center justify-center shrink-0">
              <Gauge className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white tracking-tight truncate">
                Editor de Velocidad y Ritmo
              </h2>
              <p className="text-[11px] font-mono tabular-nums text-neutral-400 truncate">
                {activeFrames.length} fot. · {timing.totalDurationSec.toFixed(2)} s totales · {timing.avgEffectiveFps.toFixed(1)} FPS prom.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasCustomTiming && (
              <button
                type="button"
                onClick={handleResetAllTiming}
                className="px-3 py-2 rounded-xl bg-neutral-800/90 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 text-xs font-semibold flex items-center gap-1.5 min-h-[40px] transition-colors"
                title="Restablecer curva y velocidad global a 1×"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restablecer 1×</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-10 h-10 rounded-xl bg-neutral-800/90 hover:bg-neutral-700 border border-neutral-700 text-neutral-300 hover:text-white flex items-center justify-center transition-colors"
              title="Cerrar editor"
              aria-label="Cerrar editor de velocidad"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* SCROLLABLE BODY */}
        <div className="p-4 sm:p-5 flex-1 min-h-0 touch-scroll-y space-y-4">
          {/* LIVE MONITOR + GLOBAL SPEED & FPS STRIP */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
            {/* Live Canvas Preview */}
            <div className="lg:col-span-5 bg-neutral-950/90 border border-white/10 rounded-2xl p-3 flex items-center gap-3">
              <div className="w-[132px] h-[84px] sm:w-[156px] sm:h-[96px] rounded-xl overflow-hidden border border-white/15 bg-black shrink-0 relative">
                <canvas
                  ref={previewCanvasRef}
                  width={312}
                  height={192}
                  className="w-full h-full block"
                />
                <span className="absolute bottom-1 left-1.5 text-[10px] font-mono tabular-nums text-white bg-black/70 px-1.5 py-0.5 rounded">
                  F{safeSelectedIdx + 1} · {selectedFrameSpeed.toFixed(2)}×
                </span>
              </div>

              <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onTogglePlay}
                    disabled={activeFrames.length <= 1}
                    className={`flex-1 min-h-[40px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors ${
                      isPlaying
                        ? 'bg-amber-400 text-neutral-950 border-amber-300'
                        : 'bg-neutral-800 hover:bg-neutral-700 text-white border-neutral-700 disabled:opacity-40'
                    }`}
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isPlaying ? 'Pausar' : 'Probar'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleLoop}
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                      isLooping
                        ? 'bg-neutral-800 border-amber-400/50 text-amber-300'
                        : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                    }`}
                    title={isLooping ? 'Bucle activado' : 'Reproducir una vez'}
                    aria-label="Alternar bucle"
                  >
                    <Repeat className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-neutral-400">
                    <span>Cabezal</span>
                    <span>
                      {(timing.frameStartTimesSec[safeSelectedIdx] ?? 0).toFixed(2)}s / {timing.totalDurationSec.toFixed(2)}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, activeFrames.length - 1)}
                    step={1}
                    value={safeSelectedIdx}
                    onChange={(e) => onSelectFrame(Number(e.target.value))}
                    className="w-full studio-slider"
                    aria-label="Fotograma en reproducción"
                  />
                </div>
              </div>
            </div>

            {/* Global FPS & Master Speed Multiplier */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-neutral-950/90 border border-white/10 rounded-2xl p-3.5 flex flex-col justify-between gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-neutral-200">FPS Base</span>
                  <EditableNumericBadge
                    value={project.fps}
                    min={1}
                    max={60}
                    suffix=" fps"
                    showSteppers
                    ariaLabel="FPS base del proyecto"
                    onChange={(nextFps) => onChangeFps(nextFps)}
                  />
                </div>
                <input
                  type="range"
                  min={1}
                  max={60}
                  step={1}
                  value={project.fps}
                  onChange={(e) => onChangeFps(Number(e.target.value))}
                  className="w-full studio-slider"
                  aria-label="Deslizador de FPS base"
                />
                <div className="grid grid-cols-5 gap-1">
                  {[8, 12, 24, 30, 60].map((presetFps) => (
                    <button
                      key={presetFps}
                      type="button"
                      onClick={() => onChangeFps(presetFps)}
                      className={`py-1.5 rounded-lg text-[11px] font-mono tabular-nums font-semibold border transition-colors ${
                        project.fps === presetFps
                          ? 'bg-neutral-700 border-neutral-400 text-white'
                          : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                      }`}
                    >
                      {presetFps}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-neutral-950/90 border border-white/10 rounded-2xl p-3.5 flex flex-col justify-between gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-neutral-200">Velocidad Global</span>
                  <EditableNumericBadge
                    value={Math.round(playbackSpeed * 100)}
                    min={10}
                    max={400}
                    suffix="%"
                    showSteppers
                    ariaLabel="Multiplicador global de velocidad en porcentaje"
                    onChange={(pct) =>
                      onChangePlaybackSpeed(clampGlobalSpeedMultiplier(pct / 100))
                    }
                  />
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={4}
                  step={0.05}
                  value={playbackSpeed}
                  onChange={(e) =>
                    onChangePlaybackSpeed(clampGlobalSpeedMultiplier(Number(e.target.value)))
                  }
                  className="w-full studio-slider"
                  aria-label="Deslizador de velocidad global"
                />
                <div className="grid grid-cols-4 gap-1">
                  {[0.5, 1, 1.5, 2].map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => onChangePlaybackSpeed(sp)}
                      className={`py-1.5 rounded-lg text-[11px] font-mono tabular-nums font-semibold border transition-colors ${
                        Math.abs(playbackSpeed - sp) < 0.02
                          ? 'bg-amber-400/20 border-amber-400/60 text-amber-200'
                          : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                      }`}
                    >
                      {sp}×
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* MODE SWITCHER */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex bg-neutral-950 border border-white/10 rounded-xl p-1 gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('curve')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 min-h-[40px] transition-colors ${
                  activeTab === 'curve'
                    ? 'bg-neutral-800 text-white border border-white/15'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <Activity className="w-4 h-4 text-amber-400" />
                <span>Curva de Velocidad</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('frames')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 min-h-[40px] transition-colors ${
                  activeTab === 'frames'
                    ? 'bg-neutral-800 text-white border border-white/15'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <Sliders className="w-4 h-4 text-sky-400" />
                <span>Por Fotograma</span>
              </button>
            </div>

            <span className="text-[11px] text-neutral-400">
              {activeTab === 'curve'
                ? 'Arrastra sobre la gráfica para esculpir aceleraciones y pausas dramáticas'
                : 'Ajusta exposición exacta (1s, 2s, Hit-Stop) o escala la duración total'}
            </span>
          </div>

          {/* TAB 1: INTERACTIVE SPEED CURVE */}
          {activeTab === 'curve' ? (
            <div className="space-y-3.5">
              <div className="bg-neutral-950 border border-white/10 rounded-2xl p-3 sm:p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="font-mono tabular-nums text-neutral-300">
                    {inspectPt ? (
                      <>
                        <span className="text-amber-300 font-semibold">F{inspectPt.idx + 1}</span>
                        <span className="text-neutral-500 mx-1.5">·</span>
                        <span>{inspectPt.speed.toFixed(2)}×</span>
                        <span className="text-neutral-500 mx-1.5">·</span>
                        <span className="text-neutral-400">
                          {inspectPt.exposure.toFixed(2)}f (
                          {Math.round(
                            (timing.frameDurationsSec[inspectPt.idx] ?? 0) * 1000
                          )}{' '}
                          ms)
                        </span>
                      </>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProjectSpeed({
                          frames: smoothFrameExposures(activeFrames),
                          speedCurvePreset: 'custom',
                        })
                      }
                      disabled={activeFrames.length < 3}
                      className="px-2.5 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 text-[11px] font-semibold flex items-center gap-1 disabled:opacity-40 min-h-[36px]"
                      title="Suavizar transiciones entre nodos"
                    >
                      <Waves className="w-3.5 h-3.5 text-sky-400" />
                      <span>Suavizar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProjectSpeed({
                          frames: reverseFrameExposures(activeFrames),
                          speedCurvePreset: 'custom',
                        })
                      }
                      disabled={activeFrames.length < 2}
                      className="px-2.5 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 text-[11px] font-semibold flex items-center gap-1 disabled:opacity-40 min-h-[36px]"
                      title="Invertir la curva temporal"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5 text-amber-300" />
                      <span>Invertir</span>
                    </button>
                  </div>
                </div>

                {/* SVG Interactive Speed Graph */}
                <div className="w-full overflow-hidden rounded-xl bg-neutral-900/70 border border-white/5">
                  <svg
                    ref={svgRef}
                    viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                    style={{ touchAction: 'none' }}
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      setIsPaintingCurve(true);
                      applyDraftPaintFromPointer(e.clientX, e.clientY, true);
                    }}
                    onPointerMove={(e) => {
                      if (isPaintingCurve) {
                        applyDraftPaintFromPointer(e.clientX, e.clientY, false);
                      }
                    }}
                    onPointerUp={(e) => {
                      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                        e.currentTarget.releasePointerCapture(e.pointerId);
                      }
                      if (isPaintingCurve) {
                        commitPaintedCurve();
                      }
                    }}
                    onPointerCancel={() => {
                      if (isPaintingCurve) {
                        commitPaintedCurve();
                      }
                    }}
                    onPointerLeave={() => {
                      if (!isPaintingCurve) setHoveredFrameIdx(null);
                    }}
                    className="w-full h-auto block cursor-crosshair select-none"
                    role="slider"
                    aria-label="Gráfica interactiva de curva de velocidad por fotograma"
                    aria-valuemin={MIN_FRAME_SPEED}
                    aria-valuemax={MAX_FRAME_SPEED}
                    aria-valuenow={selectedFrameSpeed}
                  >
                    <defs>
                      <linearGradient id="speedCurveFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.34" />
                        <stop offset="100%" stopColor="#fbbf24" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>

                    {/* Horizontal Reference Speed Lines */}
                    {speedGridTicks.map((tick) => {
                      const y = speedToPlotY(tick);
                      const isBase = tick === 1;
                      return (
                        <g key={tick}>
                          <line
                            x1={PAD_L}
                            y1={y}
                            x2={SVG_W - PAD_R}
                            y2={y}
                            stroke={isBase ? 'rgba(251, 191, 36, 0.45)' : 'rgba(255, 255, 255, 0.08)'}
                            strokeDasharray={isBase ? '5 4' : undefined}
                            strokeWidth={isBase ? 1.4 : 1}
                          />
                          <text
                            x={PAD_L - 8}
                            y={y + 4}
                            textAnchor="end"
                            fill={isBase ? '#fcd34d' : '#737373'}
                            fontSize="11"
                            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                          >
                            {tick}×
                          </text>
                        </g>
                      );
                    })}

                    {/* Vertical Playhead */}
                    {curvePoints[safeSelectedIdx] && (
                      <line
                        x1={curvePoints[safeSelectedIdx].x}
                        y1={PAD_T - 4}
                        x2={curvePoints[safeSelectedIdx].x}
                        y2={PAD_T + PLOT_H + 4}
                        stroke="rgba(56, 189, 248, 0.7)"
                        strokeWidth={1.5}
                      />
                    )}

                    {/* Area Under Curve */}
                    {areaPath && <path d={areaPath} fill="url(#speedCurveFill)" />}

                    {/* Baseline 1x subtle label */}
                    <text
                      x={SVG_W - PAD_R}
                      y={baselineY - 5}
                      textAnchor="end"
                      fill="rgba(252, 211, 77, 0.55)"
                      fontSize="10"
                      fontFamily="ui-monospace, monospace"
                    >
                      1.0× Normal
                    </text>

                    {/* Catmull-Rom Curve Stroke */}
                    {curvePath && (
                      <path
                        d={curvePath}
                        fill="none"
                        stroke="#fbbf24"
                        strokeWidth={2.75}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}

                    {/* Frame Nodes + Frame Indices */}
                    {curvePoints.map((pt, idx) => {
                      const isSelected = idx === safeSelectedIdx;
                      const showLabel =
                        activeFrames.length <= 16 ||
                        idx === 0 ||
                        idx === activeFrames.length - 1 ||
                        idx % Math.ceil(activeFrames.length / 10) === 0 ||
                        isSelected;
                      return (
                        <g key={activeFrames[idx]?.id || idx}>
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={isSelected ? 6.5 : activeFrames.length > 36 ? 3 : 4.2}
                            fill={isSelected ? '#38bdf8' : '#fbbf24'}
                            stroke="#0a0a0a"
                            strokeWidth={isSelected ? 2 : 1.2}
                          />
                          {showLabel && (
                            <text
                              x={pt.x}
                              y={SVG_H - 8}
                              textAnchor="middle"
                              fill={isSelected ? '#38bdf8' : '#737373'}
                              fontSize="10"
                              fontFamily="ui-monospace, monospace"
                            >
                              {idx + 1}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>

              {/* Presets & Intensity */}
              <div className="bg-neutral-950 border border-white/10 rounded-2xl p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-200">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>Curvas Predefinidas de Animación</span>
                  </div>
                  <div className="flex items-center gap-2.5 min-w-[200px]">
                    <span className="text-[11px] text-neutral-400 shrink-0">
                      Intensidad
                    </span>
                    <input
                      type="range"
                      min={0.25}
                      max={2}
                      step={0.05}
                      value={curveIntensity}
                      onChange={(e) => setCurveIntensity(Number(e.target.value))}
                      className="w-28 studio-slider"
                      aria-label="Intensidad de la curva predefinida"
                    />
                    <span className="text-[11px] font-mono tabular-nums text-neutral-200 w-10 text-right">
                      {Math.round(curveIntensity * 100)}%
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {SPEED_CURVE_PRESETS.map((preset) => {
                    const active = project.speedCurvePreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleApplyPreset(preset.id)}
                        className={`text-left px-3 py-2.5 rounded-xl border transition-colors min-h-[54px] ${
                          active
                            ? 'bg-amber-400/15 border-amber-400/60 text-white'
                            : 'bg-neutral-900/80 hover:bg-neutral-800 border-neutral-800 text-neutral-200'
                        }`}
                      >
                        <div className="text-xs font-semibold">{preset.label}</div>
                        <div className="text-[10px] text-neutral-400 mt-0.5 line-clamp-1">
                          {preset.description}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            /* TAB 2: PER-FRAME EXPOSURE & TARGET DURATION */
            <div className="space-y-3.5">
              {/* Visual Exposure Strip */}
              <div className="bg-neutral-950 border border-white/10 rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-neutral-200">
                    Mapa de Exposición por Fotograma
                  </span>
                  <span className="font-mono tabular-nums text-neutral-400">
                    Unidades totales: {timing.totalExposureUnits.toFixed(1)}f
                  </span>
                </div>

                <div className="flex items-end gap-1.5 overflow-x-auto touch-scroll-x pt-2 pb-1 min-h-[116px]">
                  {activeFrames.map((frame, idx) => {
                    const exp = clampFrameExposure(frame.exposure);
                    const sp = exposureToSpeed(exp);
                    const isSel = idx === safeSelectedIdx;
                    const barHeight = Math.max(22, Math.min(82, Math.round(24 + sp * 14)));
                    return (
                      <button
                        key={frame.id}
                        type="button"
                        onClick={() => onSelectFrame(idx)}
                        className={`min-w-[44px] flex-1 max-w-[74px] rounded-xl border p-1.5 flex flex-col items-center justify-end gap-1 shrink-0 transition-colors ${
                          isSel
                            ? 'bg-sky-500/20 border-sky-400 text-white'
                            : 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:border-neutral-600'
                        }`}
                        style={{ height: '98px' }}
                        title={`Fotograma ${idx + 1}: ${sp.toFixed(2)}× (${exp.toFixed(2)}f)`}
                      >
                        <div
                          className={`w-full rounded-md transition-all ${
                            isSel
                              ? 'bg-sky-400'
                              : exp > 1.05
                              ? 'bg-amber-400/75'
                              : exp < 0.95
                              ? 'bg-emerald-400/75'
                              : 'bg-neutral-600'
                          }`}
                          style={{ height: `${Math.round((barHeight / 82) * 46)}px` }}
                        />
                        <span className="text-[10px] font-mono tabular-nums font-bold leading-none">
                          F{idx + 1}
                        </span>
                        <span className="text-[9px] font-mono tabular-nums text-neutral-400 leading-none">
                          {exp === 1 ? '1×' : `${exp.toFixed(1)}f`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Frame Detail + Scene Duration Target */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="bg-neutral-950 border border-white/10 rounded-2xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">
                      Fotograma #{safeSelectedIdx + 1}
                    </span>
                    <EditableNumericBadge
                      value={Math.round(selectedFrameSpeed * 100)}
                      min={20}
                      max={400}
                      suffix="%"
                      showSteppers
                      ariaLabel={`Velocidad del fotograma ${safeSelectedIdx + 1}`}
                      onChange={(pct) =>
                        handleSetSingleFrameExposure(speedToExposure(pct / 100))
                      }
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-neutral-400">
                      <span>Exposición: {selectedExposure.toFixed(2)}f</span>
                      <span>Duración: {selectedFrameDurationMs} ms</span>
                    </div>
                    <input
                      type="range"
                      min={MIN_FRAME_EXPOSURE}
                      max={Math.min(8, MAX_FRAME_EXPOSURE)}
                      step={0.05}
                      value={Math.min(8, selectedExposure)}
                      onChange={(e) => handleSetSingleFrameExposure(Number(e.target.value))}
                      className="w-full studio-slider"
                      aria-label="Exposición del fotograma seleccionado"
                    />
                  </div>

                  <div className="grid grid-cols-5 gap-1.5">
                    {[
                      { label: '0.5f', sub: '2×', exp: 0.5 },
                      { label: '1f', sub: '1×', exp: 1 },
                      { label: '2s', sub: '0.5×', exp: 2 },
                      { label: '3s', sub: '0.33×', exp: 3 },
                      { label: '4s', sub: 'Hit-Stop', exp: 4 },
                    ].map((preset) => {
                      const active = Math.abs(selectedExposure - preset.exp) < 0.04;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => handleSetSingleFrameExposure(preset.exp)}
                          className={`py-2 px-1 rounded-xl border text-center transition-colors min-h-[44px] ${
                            active
                              ? 'bg-sky-500/20 border-sky-400 text-white'
                              : 'bg-neutral-900 hover:bg-neutral-800 border-neutral-800 text-neutral-300'
                          }`}
                        >
                          <div className="text-[11px] font-mono font-bold">{preset.label}</div>
                          <div className="text-[9px] text-neutral-400">{preset.sub}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Target Scene Duration Scaler */}
                <div className="bg-neutral-950 border border-white/10 rounded-2xl p-3.5 space-y-3 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                        <Timer className="w-4 h-4 text-emerald-400" />
                        <span>Escalar a Duración Exacta</span>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-emerald-300">
                        {targetDurationDraft.toFixed(1)} s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.3}
                      max={20}
                      step={0.1}
                      value={Math.min(20, Math.max(0.3, targetDurationDraft))}
                      onChange={(e) => setTargetDurationDraft(Number(e.target.value))}
                      className="w-full studio-slider"
                      aria-label="Duración total objetivo en segundos"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {[1, 2, 3, 5].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => {
                          setTargetDurationDraft(sec);
                          onUpdateProjectSpeed({
                            frames: scaleFramesToTargetDuration(
                              activeFrames,
                              project.fps,
                              playbackSpeed,
                              sec
                            ),
                            speedCurvePreset: 'custom',
                          });
                        }}
                        className="px-2.5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-xs font-mono font-semibold text-neutral-200 min-h-[40px]"
                      >
                        {sec}s
                      </button>
                    ))}
                    {project.audio && project.audio.duration > 0.25 && (
                      <button
                        type="button"
                        onClick={() => {
                          const audioDur = Math.max(
                            0.25,
                            project.audio!.duration - (project.audio!.offsetSeconds || 0)
                          );
                          setTargetDurationDraft(Math.round(audioDur * 10) / 10);
                          onUpdateProjectSpeed({
                            frames: scaleFramesToTargetDuration(
                              activeFrames,
                              project.fps,
                              playbackSpeed,
                              audioDur
                            ),
                            speedCurvePreset: 'custom',
                          });
                        }}
                        className="px-2.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-xs font-semibold text-emerald-200 min-h-[40px]"
                      >
                        Ajustar al Audio ({project.audio.duration.toFixed(1)}s)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProjectSpeed({
                          frames: scaleFramesToTargetDuration(
                            activeFrames,
                            project.fps,
                            playbackSpeed,
                            targetDurationDraft
                          ),
                          speedCurvePreset: 'custom',
                        })
                      }
                      className="ml-auto px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-neutral-950 text-xs font-bold min-h-[40px] transition-colors"
                    >
                      Aplicar {targetDurationDraft.toFixed(1)}s
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
