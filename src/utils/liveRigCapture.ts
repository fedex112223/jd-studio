import { BoneNode, Frame, MeshCutLine, Project } from '../types/animation';

export type LiveRigCaptureMode = 'auto-drag' | 'continuous';
export type LiveRigCaptureWriteMode = 'insert' | 'overwrite';

export interface LiveRigCaptureSample {
  timestampMs: number;
  bones: BoneNode[];
}

export interface LiveRigCaptureBuffer {
  active: boolean;
  mode: LiveRigCaptureMode;
  captureFps: number;
  startedAtMs: number;
  lastSampleAtMs: number;
  maxFrames: number;
  samples: LiveRigCaptureSample[];
}

export interface BuildLiveRigFramesOptions {
  project: Project;
  startFrameIndex: number;
  samples: LiveRigCaptureSample[];
  layerIds: string[];
  cutLinesByLayer?: Record<string, MeshCutLine[]>;
  writeMode: LiveRigCaptureWriteMode;
  timestampNow?: number;
}

export interface BuildLiveRigFramesResult {
  nextFrames: Frame[];
  firstFrameIndex: number;
  lastFrameIndex: number;
  capturedCount: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function cloneBoneNodes(bones: BoneNode[]): BoneNode[] {
  return bones.map((b) => ({ ...b }));
}

export function createLiveRigCaptureBuffer(
  mode: LiveRigCaptureMode,
  captureFps: number,
  nowMs: number,
  maxFrames = 1200
): LiveRigCaptureBuffer {
  return {
    active: true,
    mode,
    captureFps: clamp(Math.round(captureFps) || 12, 1, 60),
    startedAtMs: nowMs,
    lastSampleAtMs: -Infinity,
    maxFrames: Math.max(2, maxFrames),
    samples: [],
  };
}

/**
 * Returns the maximum joint Euclidean displacement (px) between two bone poses.
 */
export function bonesMaxDisplacement(a: BoneNode[], b: BoneNode[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const byId = new Map<string, BoneNode>();
  for (const bone of a) {
    byId.set(bone.id, bone);
  }
  let maxDist = 0;
  for (const bone of b) {
    const prev = byId.get(bone.id);
    if (!prev) continue;
    const d = Math.hypot(bone.x - prev.x, bone.y - prev.y);
    if (d > maxDist) maxDist = d;
  }
  return maxDist;
}

/**
 * Checks whether enough real-time elapsed according to captureFps to record the next frame sample.
 */
export function shouldSampleLiveRigFrame(
  buffer: LiveRigCaptureBuffer,
  nowMs: number
): boolean {
  if (!buffer.active) return false;
  if (buffer.samples.length >= buffer.maxFrames) return false;
  if (buffer.samples.length === 0) return true;
  const frameIntervalMs = 1000 / clamp(buffer.captureFps, 1, 60);
  // Adaptive tolerance prevents 60Hz RAF jitter (~15ms) from dropping 60 FPS frames while ignoring 120Hz half-ticks (~8.3ms)
  const toleranceMs = Math.min(3.5, frameIntervalMs * 0.2);
  return nowMs - buffer.lastSampleAtMs >= frameIntervalMs - toleranceMs;
}

/**
 * Records a live bone pose snapshot if the sampling interval has elapsed.
 */
export function appendLiveRigSample(
  buffer: LiveRigCaptureBuffer,
  bones: BoneNode[],
  nowMs: number
): {
  nextBuffer: LiveRigCaptureBuffer;
  recorded: boolean;
  reachedMax: boolean;
} {
  if (!shouldSampleLiveRigFrame(buffer, nowMs) || bones.length === 0) {
    return {
      nextBuffer: buffer,
      recorded: false,
      reachedMax: buffer.samples.length >= buffer.maxFrames,
    };
  }

  const nextSamples = [
    ...buffer.samples,
    {
      timestampMs: nowMs,
      bones: cloneBoneNodes(bones),
    },
  ];
  const reachedMax = nextSamples.length >= buffer.maxFrames;
  return {
    nextBuffer: {
      ...buffer,
      lastSampleAtMs: nowMs,
      samples: nextSamples,
    },
    recorded: true,
    reachedMax,
  };
}

/**
 * Trims extra trailing duplicate static poses captured at the tail of an inertia settle,
 * leaving one clean resting end frame so playback stops briskly without freezing.
 */
export function trimTrailingStaticTail(
  samples: LiveRigCaptureSample[],
  minMotionPx = 0.25,
  keepTailStatic = 1
): LiveRigCaptureSample[] {
  if (samples.length <= 2) return samples;
  let lastMovingIdx = samples.length - 1;
  while (lastMovingIdx > 1) {
    const disp = bonesMaxDisplacement(
      samples[lastMovingIdx - 1].bones,
      samples[lastMovingIdx].bones
    );
    if (disp >= minMotionPx) break;
    lastMovingIdx--;
  }
  const endIdx = Math.min(samples.length - 1, lastMovingIdx + Math.max(0, keepTailStatic));
  return samples.slice(0, endIdx + 1);
}

/**
 * Bakes captured real-time bone poses into sequential Frame records on the project timeline,
 * preserving base elements, layer peg poses, mesh cut lines, and pinned child attachments.
 */
export function buildFramesFromLiveRigCapture({
  project,
  startFrameIndex,
  samples,
  layerIds,
  cutLinesByLayer,
  writeMode,
  timestampNow = Date.now(),
}: BuildLiveRigFramesOptions): BuildLiveRigFramesResult {
  const safeStart = clamp(startFrameIndex, 0, Math.max(0, project.frames.length - 1));
  const baseFrame = project.frames[safeStart];
  if (!baseFrame || samples.length === 0) {
    return {
      nextFrames: project.frames,
      firstFrameIndex: safeStart,
      lastFrameIndex: safeStart,
      capturedCount: 0,
    };
  }

  const effectiveCutLines = cutLinesByLayer ?? baseFrame.rigCutLinesByLayer;
  const cloneCutLines = () =>
    effectiveCutLines
      ? (JSON.parse(JSON.stringify(effectiveCutLines)) as Record<string, MeshCutLine[]>)
      : undefined;

  // Drawing-only single-canvas projects apply the final live pose in-place without adding frames
  if (project.mode === 'drawing' || samples.length === 1) {
    const finalPose = cloneBoneNodes(samples[samples.length - 1].bones);
    const nextFrames = project.frames.map((frame, idx) =>
      idx === safeStart
        ? {
            ...frame,
            rigBones: finalPose,
            rigLayerIds: [...layerIds],
            rigCutLinesByLayer: cloneCutLines(),
          }
        : frame
    );
    return {
      nextFrames,
      firstFrameIndex: safeStart,
      lastFrameIndex: safeStart,
      capturedCount: 1,
    };
  }

  const cloneBaseContent = (): Omit<Frame, 'id' | 'rigBones' | 'rigLayerIds' | 'rigCutLinesByLayer'> => ({
    elements: JSON.parse(JSON.stringify(baseFrame.elements || [])),
    pegPoses: baseFrame.pegPoses ? JSON.parse(JSON.stringify(baseFrame.pegPoses)) : undefined,
    liveEffectsByLayer: baseFrame.liveEffectsByLayer
      ? JSON.parse(JSON.stringify(baseFrame.liveEffectsByLayer))
      : undefined,
    frameTransformDeltaByLayer: baseFrame.frameTransformDeltaByLayer
      ? JSON.parse(JSON.stringify(baseFrame.frameTransformDeltaByLayer))
      : undefined,
    exposure: baseFrame.exposure,
  });

  if (writeMode === 'overwrite') {
    const nextFrames = [...project.frames];
    for (let i = 0; i < samples.length; i++) {
      const targetIdx = safeStart + i;
      const poseBones = cloneBoneNodes(samples[i].bones);
      if (targetIdx < nextFrames.length) {
        const existing = nextFrames[targetIdx];
        nextFrames[targetIdx] = {
          ...existing,
          rigBones: poseBones,
          rigLayerIds: [...layerIds],
          rigCutLinesByLayer: cloneCutLines(),
        };
      } else {
        const baseContent = cloneBaseContent();
        nextFrames.push({
          id: `f-liverec-${timestampNow}-${i}`,
          ...baseContent,
          rigBones: poseBones,
          rigLayerIds: [...layerIds],
          rigCutLinesByLayer: cloneCutLines(),
        });
      }
    }
    return {
      nextFrames,
      firstFrameIndex: safeStart,
      lastFrameIndex: safeStart + samples.length - 1,
      capturedCount: samples.length,
    };
  }

  // 'insert' mode: pose 0 updates current frame, remaining poses are inserted sequentially right after
  const updatedCurrent: Frame = {
    ...baseFrame,
    rigBones: cloneBoneNodes(samples[0].bones),
    rigLayerIds: [...layerIds],
    rigCutLinesByLayer: cloneCutLines(),
  };

  const insertedFrames: Frame[] = samples.slice(1).map((sample, idx) => {
    const baseContent = cloneBaseContent();
    return {
      id: `f-liverec-${timestampNow}-${idx}`,
      ...baseContent,
      rigBones: cloneBoneNodes(sample.bones),
      rigLayerIds: [...layerIds],
      rigCutLinesByLayer: cloneCutLines(),
    };
  });

  const nextFrames = [...project.frames];
  nextFrames[safeStart] = updatedCurrent;
  nextFrames.splice(safeStart + 1, 0, ...insertedFrames);

  return {
    nextFrames,
    firstFrameIndex: safeStart,
    lastFrameIndex: safeStart + insertedFrames.length,
    capturedCount: samples.length,
  };
}
