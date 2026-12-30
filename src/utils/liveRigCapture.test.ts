import test from 'node:test';
import assert from 'node:assert/strict';
import { BoneNode, Project } from '../types/animation';
import { createBonePhysicsMemory, solveChainInertiaDrag } from './boneChainPhysics';
import {
  appendLiveRigSample,
  buildFramesFromLiveRigCapture,
  createLiveRigCaptureBuffer,
  shouldSampleLiveRigFrame,
  trimTrailingStaticTail,
} from './liveRigCapture';

function makeSkeleton(): BoneNode[] {
  return [
    { id: 'hip', parentId: null, restX: 300, restY: 300, x: 300, y: 300, layerId: 'body', label: 'Cadera' },
    { id: 'chest', parentId: 'hip', restX: 300, restY: 220, x: 300, y: 220, layerId: 'body', label: 'Pecho' },
    { id: 'rShoulder', parentId: 'chest', restX: 350, restY: 220, x: 350, y: 220, layerId: 'body', label: 'Hombro Der' },
    { id: 'rHand', parentId: 'rShoulder', restX: 430, restY: 220, x: 430, y: 220, layerId: 'body', label: 'Mano Der' },
  ];
}

function makeProject(frameCount = 2): Project {
  const frames = Array.from({ length: frameCount }, (_, idx) => ({
    id: `f-${idx}`,
    elements: [
      {
        id: `el-${idx}`,
        layerId: 'body',
        type: 'rect' as const,
        x: 260,
        y: 160,
        width: 100,
        height: 180,
        fill: '#38bdf8',
        stroke: '#000',
        strokeWidth: 2,
        opacity: 1,
      },
      {
        id: `eye-${idx}`,
        layerId: 'eyes',
        type: 'circle' as const,
        x: 295,
        y: 180,
        radius: 12,
        fill: '#fff',
        stroke: '#000',
        strokeWidth: 2,
        opacity: 1,
      },
    ],
  }));
  return {
    id: 'p-live',
    name: 'Live Rig Test',
    mode: 'animation',
    width: 800,
    height: 600,
    fps: 12,
    dpi: 72,
    paperColor: '#ffffff',
    layers: [
      { id: 'body', name: 'Cuerpo', visible: true, opacity: 1 },
      {
        id: 'eyes',
        name: 'Ojos',
        visible: true,
        opacity: 1,
        attachment: {
          enabled: true,
          targetLayerId: 'body',
          targetLocalX: 300,
          targetLocalY: 180,
          refTargetCenterX: 310,
          refTargetCenterY: 250,
          refFrameIndex: 0,
          followPosition: true,
          followRotation: true,
          followScale: true,
        },
      },
    ],
    frames,
    updatedAt: 1,
  };
}

test('shouldSampleLiveRigFrame and appendLiveRigSample enforce captureFps cadence and clone poses', () => {
  let buf = createLiveRigCaptureBuffer('auto-drag', 10, 1000, 100);
  const skel = makeSkeleton();

  assert.equal(shouldSampleLiveRigFrame(buf, 1000), true);
  const r1 = appendLiveRigSample(buf, skel, 1000);
  assert.equal(r1.recorded, true);
  buf = r1.nextBuffer;

  // Mutating original skeleton after sampling must NOT corrupt recorded snapshot
  skel[3].x = 999;
  assert.equal(buf.samples[0].bones[3].x, 430);

  // At 10 FPS (100ms interval), 1040ms should not sample yet; 1100ms should sample
  assert.equal(shouldSampleLiveRigFrame(buf, 1040), false);
  const rSkip = appendLiveRigSample(buf, skel, 1040);
  assert.equal(rSkip.recorded, false);
  assert.equal(rSkip.nextBuffer.samples.length, 1);

  assert.equal(shouldSampleLiveRigFrame(buf, 1100), true);
  const r2 = appendLiveRigSample(buf, skel, 1100);
  assert.equal(r2.recorded, true);
  assert.equal(r2.nextBuffer.samples.length, 2);
});

test('real-time chain drag produces sequential frames preserving inertia propagation & attachments', () => {
  const mem = createBonePhysicsMemory();
  let bones = makeSkeleton();
  let buf = createLiveRigCaptureBuffer('auto-drag', 12, 0, 120);
  const cfg = { enabled: true, inertia: 0.8, stiffness: 0.35, damping: 0.82, anchorMode: 'free' as const };

  // Record initial rest pose at t=0
  buf = appendLiveRigSample(buf, bones, 0).nextBuffer;

  // Simulate manual dragging of right hand over 4 real-time intervals (~84ms each)
  const handTargets = [
    { x: 460, y: 190, t: 84 },
    { x: 500, y: 160, t: 168 },
    { x: 530, y: 140, t: 252 },
    { x: 550, y: 130, t: 336 },
  ];
  for (const step of handTargets) {
    bones = solveChainInertiaDrag(bones, 'rHand', step.x, step.y, cfg, mem);
    buf = appendLiveRigSample(buf, bones, step.t).nextBuffer;
  }

  assert.equal(buf.samples.length, 5);
  // Chain inertia moved shoulder & chest along with hand!
  const finalSample = buf.samples[buf.samples.length - 1].bones;
  assert.ok(finalSample[3].x > 540);
  assert.ok(finalSample[2].x > 360);

  const proj = makeProject(2);
  const baked = buildFramesFromLiveRigCapture({
    project: proj,
    startFrameIndex: 0,
    samples: buf.samples,
    layerIds: ['body'],
    writeMode: 'insert',
    timestampNow: 5000,
  });

  // Original frame 1 should remain pushed to index 5, while 5 captured poses occupy indices 0..4
  assert.equal(baked.capturedCount, 5);
  assert.equal(baked.nextFrames.length, 6);
  assert.equal(baked.firstFrameIndex, 0);
  assert.equal(baked.lastFrameIndex, 4);
  assert.equal(baked.nextFrames[5].id, 'f-1');
  assert.deepEqual(baked.nextFrames[4].rigLayerIds, ['body']);
  assert.ok((baked.nextFrames[4].rigBones?.[3].x ?? 0) > 540);
});

test('overwrite writeMode updates existing frames before appending overflow frames', () => {
  const proj = makeProject(3);
  const s = makeSkeleton();
  const samples = [0, 1, 2, 3].map((i) => ({
    timestampMs: i * 100,
    bones: s.map((b) => (b.id === 'rHand' ? { ...b, x: b.x + i * 25 } : { ...b })),
  }));

  const res = buildFramesFromLiveRigCapture({
    project: proj,
    startFrameIndex: 1,
    samples,
    layerIds: ['body'],
    writeMode: 'overwrite',
    timestampNow: 7000,
  });

  // Start at index 1 across 3 existing frames [0,1,2] + 4 samples => indices 1,2 updated, 3,4 appended => total 5 frames
  assert.equal(res.nextFrames.length, 5);
  assert.equal(res.nextFrames[0].rigBones, undefined);
  assert.equal(res.nextFrames[1].id, 'f-1');
  assert.equal(res.nextFrames[1].rigBones?.[3].x, 430);
  assert.equal(res.nextFrames[2].id, 'f-2');
  assert.equal(res.nextFrames[2].rigBones?.[3].x, 455);
  assert.equal(res.nextFrames[4].rigBones?.[3].x, 505);
});

test('trimTrailingStaticTail trims duplicate idle frames while keeping final resting pose', () => {
  const s = makeSkeleton();
  const samples = [
    { timestampMs: 0, bones: s.map((b) => ({ ...b })) },
    { timestampMs: 80, bones: s.map((b) => (b.id === 'rHand' ? { ...b, x: 470 } : { ...b })) },
    { timestampMs: 160, bones: s.map((b) => (b.id === 'rHand' ? { ...b, x: 490 } : { ...b })) },
    { timestampMs: 240, bones: s.map((b) => (b.id === 'rHand' ? { ...b, x: 490.05 } : { ...b })) },
    { timestampMs: 320, bones: s.map((b) => (b.id === 'rHand' ? { ...b, x: 490.05 } : { ...b })) },
    { timestampMs: 400, bones: s.map((b) => (b.id === 'rHand' ? { ...b, x: 490.05 } : { ...b })) },
  ];

  const trimmed = trimTrailingStaticTail(samples, 0.25, 1);
  assert.equal(trimmed.length, 4);
  assert.equal(trimmed[trimmed.length - 1].timestampMs, 240);
});

test('60 FPS capture samples cleanly on ~15-16.7ms 60Hz ticks without double-sampling 8.3ms 120Hz ticks', () => {
  let buf = createLiveRigCaptureBuffer('continuous', 60, 0, 1200);
  const skel = makeSkeleton();

  // First sample at t=0
  buf = appendLiveRigSample(buf, skel, 0).nextBuffer;
  assert.equal(buf.samples.length, 1);

  // 120Hz half-tick at 8.3ms should be skipped
  const halfTick = appendLiveRigSample(buf, skel, 8.3);
  assert.equal(halfTick.recorded, false);

  // Slightly early 60Hz RAF tick at 15.2ms should still be captured cleanly at 60 FPS
  const frame60 = appendLiveRigSample(buf, skel, 15.2);
  assert.equal(frame60.recorded, true);
  buf = frame60.nextBuffer;
  assert.equal(buf.samples.length, 2);

  // Simulate 60 frames over 1 second (~16.67ms cadence)
  for (let i = 2; i < 60; i++) {
    const res = appendLiveRigSample(buf, skel, Math.round(i * (1000 / 60) * 10) / 10);
    assert.equal(res.recorded, true);
    buf = res.nextBuffer;
  }
  assert.equal(buf.samples.length, 60);
});

