import { CameraKeyframe, Point, Project } from '../types/animation';

export async function analyzeAudioFile(file: File): Promise<{
  dataUrl: string;
  name: string;
  duration: number;
  peaks: number[];
}> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const res = ev.target?.result as string;
      if (res) resolve(res);
      else reject(new Error('No se pudo leer el archivo de audio'));
    };
    reader.onerror = () => reject(new Error('Error leyendo archivo de audio'));
    reader.readAsDataURL(file);
  });

  // Extract metadata duration cleanly
  const metaDuration = await new Promise<number>((resolve) => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      const d = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 3;
      resolve(d);
    };
    audio.onerror = () => resolve(3);
    audio.src = dataUrl;
  });

  let duration = metaDuration;
  let peaks: number[] = [];

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const arrayBuf = await file.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
      if (decoded.duration > 0) {
        duration = decoded.duration;
      }
      const ch = decoded.getChannelData(0);
      const barCount = 120;
      const blockSize = Math.max(1, Math.floor(ch.length / barCount));
      let maxAmp = 0.001;
      const raw: number[] = [];
      for (let i = 0; i < barCount; i++) {
        const start = i * blockSize;
        const end = Math.min(ch.length, start + blockSize);
        let peak = 0;
        for (let j = start; j < end; j += Math.max(1, Math.floor((end - start) / 40))) {
          const v = Math.abs(ch[j]);
          if (v > peak) peak = v;
        }
        if (peak > maxAmp) maxAmp = peak;
        raw.push(peak);
      }
      peaks = raw.map((v) => Math.round((v / maxAmp) * 100) / 100);
      ctx.close().catch(() => {});
    }
  } catch {
    // Fallback synthetic flat-ish waveform if browser cannot decode compressed audio in AudioContext
    peaks = Array.from({ length: 80 }, (_, i) =>
      Math.round((0.25 + 0.55 * Math.abs(Math.sin(i * 0.45))) * 100) / 100
    );
  }

  return {
    dataUrl,
    name: file.name.replace(/\.[^.]+$/, '') || 'Audio',
    duration,
    peaks,
  };
}

export function computeTargetFramesForAudio(
  duration: number,
  offsetSeconds: number,
  fps: number,
  maxFrames = 240
): number {
  const eff = Math.max(0.25, duration - Math.max(0, offsetSeconds));
  return Math.max(2, Math.min(maxFrames, Math.round(eff * Math.max(1, fps))));
}

export function computeTargetFpsForAudio(
  duration: number,
  offsetSeconds: number,
  frameCount: number
): number {
  const eff = Math.max(0.25, duration - Math.max(0, offsetSeconds));
  return Math.max(1, Math.min(60, Math.round(Math.max(1, frameCount) / eff)));
}

export function evaluateCameraAtFrame(
  project: Project,
  frameIndex: number
): { x: number; y: number; zoom: number; rotation: number; shake: number } {
  const kfs = [...(project.cameraKeyframes || [])].sort(
    (a, b) => a.frameIndex - b.frameIndex
  );
  if (kfs.length === 0) {
    return { x: 0, y: 0, zoom: 1, rotation: 0, shake: 0 };
  }
  if (frameIndex <= kfs[0].frameIndex) {
    return { ...kfs[0] };
  }
  if (frameIndex >= kfs[kfs.length - 1].frameIndex) {
    return { ...kfs[kfs.length - 1] };
  }

  let a: CameraKeyframe = kfs[0];
  let b: CameraKeyframe = kfs[kfs.length - 1];
  for (let i = 0; i < kfs.length - 1; i++) {
    if (frameIndex >= kfs[i].frameIndex && frameIndex <= kfs[i + 1].frameIndex) {
      a = kfs[i];
      b = kfs[i + 1];
      break;
    }
  }
  const span = Math.max(1, b.frameIndex - a.frameIndex);
  const tRaw = (frameIndex - a.frameIndex) / span;
  // Smooth cubic ease-in-out
  const t = tRaw < 0.5 ? 4 * tRaw * tRaw * tRaw : 1 - Math.pow(-2 * tRaw + 2, 3) / 2;

  const shake = a.shake + (b.shake - a.shake) * t;
  const sx =
    shake > 0
      ? Math.sin(frameIndex * 12.9898) * shake * 0.85
      : 0;
  const sy =
    shake > 0
      ? Math.cos(frameIndex * 78.233) * shake * 0.85
      : 0;

  return {
    x: a.x + (b.x - a.x) * t + sx,
    y: a.y + (b.y - a.y) * t + sy,
    zoom: a.zoom + (b.zoom - a.zoom) * t,
    rotation: a.rotation + (b.rotation - a.rotation) * t,
    shake,
  };
}

export function buildSmoothCurvePoints(
  anchors: Point[],
  tension = 0.5,
  closed = false,
  samplesPerSegment = 14
): Point[] {
  if (anchors.length < 2) return [...anchors];
  if (anchors.length === 2 && !closed) {
    const out: Point[] = [];
    for (let i = 0; i <= samplesPerSegment; i++) {
      const t = i / samplesPerSegment;
      out.push({
        x: anchors[0].x + (anchors[1].x - anchors[0].x) * t,
        y: anchors[0].y + (anchors[1].y - anchors[0].y) * t,
      });
    }
    return out;
  }

  const pts = closed ? [...anchors] : anchors;
  const n = pts.length;
  const getPt = (idx: number) => {
    if (closed) {
      return pts[((idx % n) + n) % n];
    }
    return pts[Math.max(0, Math.min(n - 1, idx))];
  };

  const out: Point[] = [];
  const segCount = closed ? n : n - 1;
  const scale = Math.max(0.05, Math.min(1.2, tension));

  for (let i = 0; i < segCount; i++) {
    const p0 = getPt(i - 1);
    const p1 = getPt(i);
    const p2 = getPt(i + 1);
    const p3 = getPt(i + 2);

    for (let s = 0; s < samplesPerSegment; s++) {
      const t = s / samplesPerSegment;
      const t2 = t * t;
      const t3 = t2 * t;

      const m1x = (p2.x - p0.x) * 0.5 * scale;
      const m1y = (p2.y - p0.y) * 0.5 * scale;
      const m2x = (p3.x - p1.x) * 0.5 * scale;
      const m2y = (p3.y - p1.y) * 0.5 * scale;

      const h00 = 2 * t3 - 3 * t2 + 1;
      const h10 = t3 - 2 * t2 + t;
      const h01 = -2 * t3 + 3 * t2;
      const h11 = t3 - t2;

      out.push({
        x: h00 * p1.x + h10 * m1x + h01 * p2.x + h11 * m2x,
        y: h00 * p1.y + h10 * m1y + h01 * p2.y + h11 * m2y,
      });
    }
  }
  out.push(closed ? { ...pts[0] } : { ...pts[n - 1] });
  return out;
}
