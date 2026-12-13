import { Frame, SpeedCurvePresetId } from '../types/animation';

export const MIN_FRAME_EXPOSURE = 0.2;
export const MAX_FRAME_EXPOSURE = 12;
export const MIN_FRAME_SPEED = 0.2;
export const MAX_FRAME_SPEED = 4.0;
export const MIN_GLOBAL_SPEED = 0.1;
export const MAX_GLOBAL_SPEED = 4.0;

export interface TimelineTiming {
  baseFps: number;
  globalMultiplier: number;
  effectiveBaseFps: number;
  frameExposures: number[];
  frameDurationsSec: number[];
  frameStartTimesSec: number[];
  totalDurationSec: number;
  totalExposureUnits: number;
  avgEffectiveFps: number;
}

export interface SpeedCurvePresetMeta {
  id: Exclude<SpeedCurvePresetId, 'custom'>;
  label: string;
  description: string;
}

export const SPEED_CURVE_PRESETS: SpeedCurvePresetMeta[] = [
  { id: 'constant', label: 'Uniforme 1×', description: 'Velocidad pareja en todos los fotogramas' },
  { id: 'ease-in', label: 'Acelerar', description: 'Arranque lento que gana velocidad al final' },
  { id: 'ease-out', label: 'Frenar', description: 'Entrada rápida con desaceleración suave' },
  { id: 'ease-in-out', label: 'Curva S', description: 'Inicio suave, centro veloz y cierre contenido' },
  { id: 'impact-hitstop', label: 'Impacto / Hit-Stop', description: 'Pausa dramática en el centro con salida veloz' },
  { id: 'flash-burst', label: 'Ráfaga Sakuga', description: 'Anticipación lenta y ráfaga explosiva' },
  { id: 'pulse', label: 'Pulso Rítmico', description: 'Oscilación continua entre lento y rápido' },
  { id: 'twos', label: 'Todo en 2s', description: 'Cada fotograma dura el doble (ritmo clásico)' },
  { id: 'alternating-1-2', label: 'Cadencia 1s–2s', description: 'Alterna acentos rápidos y pausas en 2s' },
];

export function clampFrameExposure(exposure?: number): number {
  if (typeof exposure !== 'number' || !Number.isFinite(exposure)) return 1;
  return Math.max(MIN_FRAME_EXPOSURE, Math.min(MAX_FRAME_EXPOSURE, exposure));
}

export function clampGlobalSpeedMultiplier(multiplier?: number): number {
  if (typeof multiplier !== 'number' || !Number.isFinite(multiplier)) return 1;
  return Math.max(MIN_GLOBAL_SPEED, Math.min(MAX_GLOBAL_SPEED, multiplier));
}

export function exposureToSpeed(exposure?: number): number {
  const exp = clampFrameExposure(exposure);
  return Math.max(MIN_FRAME_SPEED, Math.min(MAX_FRAME_SPEED, 1 / exp));
}

export function speedToExposure(speed: number): number {
  const safeSpeed = Math.max(MIN_FRAME_SPEED, Math.min(MAX_FRAME_SPEED, Number(speed) || 1));
  return Math.round(clampFrameExposure(1 / safeSpeed) * 100) / 100;
}

export function computeTimelineTiming(
  frames: Frame[],
  baseFps: number,
  globalMultiplier: number = 1
): TimelineTiming {
  const safeBaseFps = Math.max(1, Math.min(60, Number(baseFps) || 12));
  const safeGlobal = clampGlobalSpeedMultiplier(globalMultiplier);
  const effectiveBaseFps = Math.max(0.25, safeBaseFps * safeGlobal);

  if (!frames || frames.length === 0) {
    return {
      baseFps: safeBaseFps,
      globalMultiplier: safeGlobal,
      effectiveBaseFps,
      frameExposures: [],
      frameDurationsSec: [],
      frameStartTimesSec: [],
      totalDurationSec: 0,
      totalExposureUnits: 0,
      avgEffectiveFps: effectiveBaseFps,
    };
  }

  const frameExposures: number[] = [];
  const frameDurationsSec: number[] = [];
  const frameStartTimesSec: number[] = [];
  let cursor = 0;
  let totalUnits = 0;

  for (let i = 0; i < frames.length; i++) {
    const exp = clampFrameExposure(frames[i]?.exposure);
    const durSec = exp / effectiveBaseFps;
    frameExposures.push(exp);
    frameStartTimesSec.push(cursor);
    frameDurationsSec.push(durSec);
    cursor += durSec;
    totalUnits += exp;
  }

  const totalDurationSec = Math.max(0.01, cursor);
  const avgEffectiveFps = frames.length / totalDurationSec;

  return {
    baseFps: safeBaseFps,
    globalMultiplier: safeGlobal,
    effectiveBaseFps,
    frameExposures,
    frameDurationsSec,
    frameStartTimesSec,
    totalDurationSec,
    totalExposureUnits: totalUnits,
    avgEffectiveFps,
  };
}

export function findFrameIndexAtTime(timing: TimelineTiming, timeSec: number): number {
  const starts = timing.frameStartTimesSec;
  const count = starts.length;
  if (count <= 1) return 0;

  const t = Math.max(0, timeSec);
  if (t >= timing.totalDurationSec) {
    return count - 1;
  }

  let lo = 0;
  let hi = count - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const start = starts[mid];
    const end = mid + 1 < count ? starts[mid + 1] : timing.totalDurationSec;
    if (t >= start && t < end) {
      return mid;
    }
    if (t < start) {
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }
  return Math.max(0, Math.min(count - 1, lo));
}

export function evaluateSpeedPresetAt(
  presetId: Exclude<SpeedCurvePresetId, 'custom'>,
  tNorm: number,
  frameIndex: number,
  intensity: number = 1
): number {
  const u = Math.max(0, Math.min(1, tNorm));
  const k = Math.max(0.25, Math.min(2, intensity));

  const scaleFromOne = (speedAtK1: number) => {
    const delta = speedAtK1 - 1;
    return Math.max(MIN_FRAME_SPEED, Math.min(MAX_FRAME_SPEED, 1 + delta * k));
  };

  switch (presetId) {
    case 'constant':
      return 1;
    case 'ease-in': {
      const sp = 0.42 + Math.pow(u, 2.0) * 1.95;
      return scaleFromOne(sp);
    }
    case 'ease-out': {
      const sp = 0.42 + Math.pow(1 - u, 2.0) * 1.95;
      return scaleFromOne(sp);
    }
    case 'ease-in-out': {
      const bell = Math.sin(u * Math.PI);
      const sp = 0.48 + Math.pow(bell, 1.5) * 1.9;
      return scaleFromOne(sp);
    }
    case 'impact-hitstop': {
      const dist = Math.abs(u - 0.5) / 0.5;
      if (dist < 0.24) {
        return scaleFromOne(0.25);
      }
      const sp = 1.1 + Math.pow(dist, 1.2) * 1.35;
      return scaleFromOne(sp);
    }
    case 'flash-burst': {
      if (u < 0.35) {
        return scaleFromOne(0.45);
      }
      if (u < 0.72) {
        return scaleFromOne(2.75);
      }
      const tail = (u - 0.72) / 0.28;
      return scaleFromOne(2.75 - tail * 2.15);
    }
    case 'pulse': {
      const wave = 0.5 + 0.5 * Math.sin(u * Math.PI * 4 - Math.PI / 2);
      return scaleFromOne(0.5 + wave * 1.85);
    }
    case 'twos':
      return 0.5;
    case 'alternating-1-2':
      return frameIndex % 2 === 0 ? 1 : 0.5;
    default:
      return 1;
  }
}

export function applySpeedCurvePresetToFrames(
  frames: Frame[],
  presetId: Exclude<SpeedCurvePresetId, 'custom'>,
  intensity: number = 1
): Frame[] {
  const n = frames.length;
  return frames.map((frame, idx) => {
    const tNorm = n <= 1 ? 0.5 : idx / (n - 1);
    const speed = evaluateSpeedPresetAt(presetId, tNorm, idx, intensity);
    const exp = presetId === 'constant' ? undefined : speedToExposure(speed);
    if (exp === undefined || Math.abs(exp - 1) < 0.015) {
      const next = { ...frame };
      delete next.exposure;
      return next;
    }
    return { ...frame, exposure: exp };
  });
}

export function smoothFrameExposures(frames: Frame[]): Frame[] {
  if (frames.length <= 2) return frames;
  const speeds = frames.map((f) => exposureToSpeed(f.exposure));
  return frames.map((frame, idx) => {
    if (idx === 0 || idx === frames.length - 1) return frame;
    const blended = speeds[idx - 1] * 0.25 + speeds[idx] * 0.5 + speeds[idx + 1] * 0.25;
    const exp = speedToExposure(blended);
    if (Math.abs(exp - 1) < 0.015) {
      const next = { ...frame };
      delete next.exposure;
      return next;
    }
    return { ...frame, exposure: exp };
  });
}

export function reverseFrameExposures(frames: Frame[]): Frame[] {
  if (frames.length <= 1) return frames;
  const exps = frames.map((f) => f.exposure);
  return frames.map((frame, idx) => {
    const revExp = exps[frames.length - 1 - idx];
    if (revExp === undefined || Math.abs(revExp - 1) < 0.015) {
      const next = { ...frame };
      delete next.exposure;
      return next;
    }
    return { ...frame, exposure: revExp };
  });
}

export function scaleFramesToTargetDuration(
  frames: Frame[],
  baseFps: number,
  globalMultiplier: number,
  targetDurationSec: number
): Frame[] {
  if (frames.length === 0) return frames;
  const current = computeTimelineTiming(frames, baseFps, globalMultiplier);
  const safeTarget = Math.max(0.15, Math.min(120, targetDurationSec));
  const factor = safeTarget / Math.max(0.01, current.totalDurationSec);

  return frames.map((frame) => {
    const scaled = Math.round(clampFrameExposure(clampFrameExposure(frame.exposure) * factor) * 100) / 100;
    if (Math.abs(scaled - 1) < 0.015) {
      const next = { ...frame };
      delete next.exposure;
      return next;
    }
    return { ...frame, exposure: scaled };
  });
}
