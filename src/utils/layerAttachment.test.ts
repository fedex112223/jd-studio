import assert from 'node:assert/strict';
import test from 'node:test';
import { CanvasElement, Frame, LayerMeta } from '../types/animation';
import {
  clearBrokenAttachmentsOnLayerDelete,
  computeAttachmentGroupWorldBounds,
  computeLayerAttachmentMatrix,
  computeLayerElementWorldRectCorners,
  computeLayerParentTransformMatrix,
  computeLayerRenderTransformMatrix,
  computeLayerScratchBounds,
  computeMaterialLocalPlacement,
  computeTransformSessionDelta,
  createLayerAttachmentConfig,
  decomposeAffineRigid,
  getAttachmentGroupLayerIds,
  getEffectiveLayerElementsForFrame,
  layerLocalToWorldPoint,
  resolveAttachmentGroupRoot,
  worldToLayerLocalPoint,
  wouldCreateAttachmentCycle,
} from './layerAttachment';

function makeCircle(id: string, layerId: string, x: number, y: number, radius = 65): CanvasElement {
  return {
    id,
    layerId,
    type: 'circle',
    x,
    y,
    radius,
    fill: '#ff5555',
    stroke: '#111111',
    strokeWidth: 4,
    opacity: 1,
  };
}

function makeBitmap(
  id: string,
  layerId: string,
  x: number,
  y: number,
  width: number,
  height: number
): CanvasElement {
  return {
    id,
    layerId,
    type: 'bitmap',
    x,
    y,
    width,
    height,
    dataUrl: 'data:image/png;base64,AAAA',
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: 1,
  };
}

function makeFrame(id: string, elements: CanvasElement[], pegPoses?: Frame['pegPoses']): Frame {
  return {
    id,
    elements,
    ...(pegPoses ? { pegPoses } : {}),
  };
}

function applyPoint(m: [number, number, number, number, number, number], x: number, y: number) {
  return {
    x: m[0] * x + m[2] * y + m[4],
    y: m[1] * x + m[3] * y + m[5],
  };
}

test('createLayerAttachmentConfig produces identity (zero jump) at reference frame', () => {
  const ball = makeCircle('b1', 'ball', 600, 200, 65);
  const eyes = makeBitmap('e1', 'eyes', 540, 175, 120, 40);
  const frames = [makeFrame('f1', [ball, eyes])];
  const layers: LayerMeta[] = [
    { id: 'ball', name: 'Animación', visible: true, opacity: 1 },
    { id: 'eyes', name: 'Ojos', visible: true, opacity: 1 },
  ];

  const att = createLayerAttachmentConfig({
    layers,
    childLayerId: 'eyes',
    targetLayerId: 'ball',
    width: 1200,
    height: 900,
    frames,
    currentFrameIndex: 0,
    liveTimeSec: 0,
  });
  assert.ok(att);
  layers[1].attachment = att;

  const res = computeLayerAttachmentMatrix(layers[1], layers, frames[0].elements, 1200, 900, null, 0, frames, 0);
  assert.equal(res.hasTransform, false);
  assert.ok(Math.abs(res.deltaX) < 1e-4);
  assert.ok(Math.abs(res.deltaY) < 1e-4);
  assert.ok(Math.abs(res.deltaRotDeg) < 1e-4);
});

test('tracks frame-by-frame artwork displacement (Rebote Clásico ball -> pinned eyes)', () => {
  const ballF1 = makeCircle('b1', 'ball', 600, 200, 65);
  const eyesF1 = makeBitmap('e1', 'eyes', 540, 175, 120, 40);
  const ballF3 = makeCircle('b3', 'ball', 600, 680, 65);

  const frames = [
    makeFrame('f1', [ballF1, eyesF1]),
    makeFrame('f2', [makeCircle('b2', 'ball', 600, 420, 65)]),
    makeFrame('f3', [ballF3]),
  ];
  const layers: LayerMeta[] = [
    { id: 'ball', name: 'Animación', visible: true, opacity: 1 },
    { id: 'eyes', name: 'Ojos', visible: true, opacity: 1 },
  ];

  const att = createLayerAttachmentConfig({
    layers,
    childLayerId: 'eyes',
    targetLayerId: 'ball',
    width: 1200,
    height: 900,
    frames,
    currentFrameIndex: 0,
  });
  assert.ok(att);
  layers[1].attachment = att;

  const resF3 = computeLayerAttachmentMatrix(
    layers[1],
    layers,
    frames[2].elements,
    1200,
    900,
    null,
    0,
    frames,
    2
  );
  assert.equal(resF3.hasTransform, true);
  assert.ok(Math.abs(resF3.deltaX) < 0.01);
  assert.ok(Math.abs(resF3.deltaY - 480) < 0.01);

  const movedCenter = applyPoint(resF3.matrix, 600, 195);
  assert.ok(Math.abs(movedCenter.x - 600) < 0.01);
  assert.ok(Math.abs(movedCenter.y - 675) < 0.01);
});

test('supports reverse pinning (bottom layer pinned to top layer)', () => {
  const frames = [
    makeFrame('f1', [makeCircle('top1', 'top', 400, 300, 50), makeBitmap('bot1', 'bot', 350, 280, 100, 40)]),
    makeFrame('f2', [makeCircle('top2', 'top', 580, 460, 50)]),
  ];
  const layers: LayerMeta[] = [
    { id: 'bot', name: 'Capa Inferior', visible: true, opacity: 1 },
    { id: 'top', name: 'Capa Superior', visible: true, opacity: 1 },
  ];

  const att = createLayerAttachmentConfig({
    layers,
    childLayerId: 'bot',
    targetLayerId: 'top',
    width: 1200,
    height: 900,
    frames,
    currentFrameIndex: 0,
  });
  assert.ok(att);
  layers[0].attachment = att;

  const res = computeLayerAttachmentMatrix(layers[0], layers, frames[1].elements, 1200, 900, null, 0, frames, 1);
  assert.ok(Math.abs(res.deltaX - 180) < 0.01);
  assert.ok(Math.abs(res.deltaY - 160) < 0.01);
});

test('tracks liveTransform motion loop translation and rotation around target center', () => {
  const frames = [makeFrame('f1', [makeCircle('b1', 'ball', 600, 450, 60), makeBitmap('e1', 'eyes', 540, 430, 120, 40)])];
  const layers: LayerMeta[] = [
    {
      id: 'ball',
      name: 'Bola',
      visible: true,
      opacity: 1,
      liveTransform: {
        offsetX: 0,
        offsetY: 0,
        rotation: 0,
        scale: 1,
        motionLoop: {
          enabled: true,
          mode: 'horizontal',
          speed: 1,
          amplitudeX: 100,
          amplitudeY: 0,
          rotateAngle: 0,
        },
      },
    },
    { id: 'eyes', name: 'Ojos', visible: true, opacity: 1 },
  ];

  const att = createLayerAttachmentConfig({
    layers,
    childLayerId: 'eyes',
    targetLayerId: 'ball',
    width: 1200,
    height: 900,
    frames,
    currentFrameIndex: 0,
    liveTimeSec: 0,
  });
  assert.ok(att);
  layers[1].attachment = att;

  // At t = PI / (2 * 2.6), sin(t * 2.6) === 1 => offsetX = +100
  const peakTime = Math.PI / (2 * 2.6);
  const res = computeLayerAttachmentMatrix(layers[1], layers, frames[0].elements, 1200, 900, null, peakTime, frames, 0);
  assert.ok(Math.abs(res.deltaX - 100) < 0.5);
  assert.ok(Math.abs(res.deltaY) < 0.5);
});

test('prevents shear/skew distortion when target has non-uniform peg scale + rotation', () => {
  const frames = [
    makeFrame('f1', [makeCircle('b1', 'ball', 600, 450, 60), makeBitmap('e1', 'eyes', 550, 430, 100, 40)]),
    makeFrame('f2', [makeCircle('b2', 'ball', 600, 450, 60)], {
      ball: { offsetX: 80, offsetY: -40, rotation: 35, scaleX: 1.8, scaleY: 0.6 },
    }),
  ];
  const layers: LayerMeta[] = [
    { id: 'ball', name: 'Cuerpo', visible: true, opacity: 1 },
    { id: 'eyes', name: 'Ojos', visible: true, opacity: 1 },
  ];

  const att = createLayerAttachmentConfig({
    layers,
    childLayerId: 'eyes',
    targetLayerId: 'ball',
    width: 1200,
    height: 900,
    frames,
    currentFrameIndex: 0,
    followScale: true,
    preserveAspect: true,
  });
  assert.ok(att);
  layers[1].attachment = att;

  const res = computeLayerAttachmentMatrix(
    layers[1],
    layers,
    frames[1].elements,
    1200,
    900,
    frames[1].pegPoses,
    0,
    frames,
    1
  );

  // Verify strict orthogonality (zero shear) and uniform scaling
  const [a, b, c, d] = res.matrix;
  const dot = a * c + b * d;
  const lenX = Math.hypot(a, b);
  const lenY = Math.hypot(c, d);
  const expectedUniform = Math.sqrt(1.8 * 0.6);

  assert.ok(Math.abs(dot) < 1e-6, `Expected zero shear dot product, got ${dot}`);
  assert.ok(Math.abs(lenX - lenY) < 1e-6, `Expected uniform scale, got ${lenX} vs ${lenY}`);
  assert.ok(Math.abs(lenX - expectedUniform) < 1e-4, `Expected ~${expectedUniform}, got ${lenX}`);

  const dec = decomposeAffineRigid(res.matrix);
  assert.ok(Math.abs(dec.rotationDeg - 35) < 0.05);
});

test('prevents multi-level cycles across attachment and peg links', () => {
  const layers: LayerMeta[] = [
    { id: 'a', name: 'A', visible: true, opacity: 1 },
    {
      id: 'b',
      name: 'B',
      visible: true,
      opacity: 1,
      attachment: {
        enabled: true,
        targetLayerId: 'a',
        targetLocalX: 0,
        targetLocalY: 0,
        refTargetCenterX: 0,
        refTargetCenterY: 0,
        refFrameIndex: 0,
        followPosition: true,
        followRotation: true,
        followScale: false,
      },
    },
    {
      id: 'c',
      name: 'C',
      visible: true,
      opacity: 1,
      peg: {
        parentLayerId: 'b',
        offsetX: 0,
        offsetY: 0,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
      },
    },
  ];

  assert.equal(wouldCreateAttachmentCycle(layers, 'a', 'a'), true);
  assert.equal(wouldCreateAttachmentCycle(layers, 'a', 'c'), true);
  assert.equal(wouldCreateAttachmentCycle(layers, 'b', 'c'), true);
  assert.equal(wouldCreateAttachmentCycle(layers, 'c', 'a'), false);
});

test('multi-level fixation chain propagates motion cleanly', () => {
  const frames = [
    makeFrame('f1', [
      makeCircle('body1', 'body', 500, 400, 80),
      makeCircle('head1', 'head', 500, 280, 50),
      makeBitmap('hat1', 'hat', 470, 220, 60, 30),
    ]),
    makeFrame('f2', [makeCircle('body2', 'body', 700, 550, 80)]),
  ];
  const layers: LayerMeta[] = [
    { id: 'body', name: 'Cuerpo', visible: true, opacity: 1 },
    { id: 'head', name: 'Cabeza', visible: true, opacity: 1 },
    { id: 'hat', name: 'Sombrero', visible: true, opacity: 1 },
  ];

  layers[1].attachment = createLayerAttachmentConfig({
    layers,
    childLayerId: 'head',
    targetLayerId: 'body',
    width: 1200,
    height: 900,
    frames,
    currentFrameIndex: 0,
  });
  layers[2].attachment = createLayerAttachmentConfig({
    layers,
    childLayerId: 'hat',
    targetLayerId: 'head',
    width: 1200,
    height: 900,
    frames,
    currentFrameIndex: 0,
  });

  const hatRes = computeLayerAttachmentMatrix(layers[2], layers, frames[1].elements, 1200, 900, null, 0, frames, 1);
  assert.ok(Math.abs(hatRes.deltaX - 200) < 0.01);
  assert.ok(Math.abs(hatRes.deltaY - 150) < 0.01);
});

test('getEffectiveLayerElementsForFrame holds artwork from refFrameIndex across empty frames', () => {
  const eyes = makeBitmap('e1', 'eyes', 540, 175, 120, 40);
  const ballF1 = makeCircle('b1', 'ball', 600, 200, 65);
  const ballF3 = makeCircle('b3', 'ball', 600, 680, 65);
  const frames = [
    makeFrame('f1', [ballF1, eyes]),
    makeFrame('f2', [makeCircle('b2', 'ball', 600, 420, 65)]),
    makeFrame('f3', [ballF3]),
  ];
  const eyesLayer: LayerMeta = {
    id: 'eyes',
    name: 'Ojos',
    visible: true,
    opacity: 1,
    attachment: {
      enabled: true,
      targetLayerId: 'ball',
      targetLocalX: 600,
      targetLocalY: 200,
      refTargetCenterX: 600,
      refTargetCenterY: 200,
      refFrameIndex: 0,
      followPosition: true,
      followRotation: true,
      followScale: false,
      preserveAspect: true,
      holdFromRefFrame: true,
    },
  };

  const effF3 = getEffectiveLayerElementsForFrame(eyesLayer, frames[2].elements, frames, 2);
  assert.equal(effF3.isHeldFromOtherFrame, true);
  assert.equal(effF3.sourceFrameIndex, 0);
  assert.ok(effF3.elements.some((el) => el.id === 'e1'));

  const noHoldLayer: LayerMeta = {
    ...eyesLayer,
    attachment: { ...eyesLayer.attachment!, holdFromRefFrame: false },
  };
  const effNoHold = getEffectiveLayerElementsForFrame(noHoldLayer, frames[2].elements, frames, 2);
  assert.equal(effNoHold.isHeldFromOtherFrame, false);
  assert.equal(effNoHold.sourceFrameIndex, 2);
});

test('clearBrokenAttachmentsOnLayerDelete removes dangling references only', () => {
  const layers: LayerMeta[] = [
    { id: 'ball', name: 'Bola', visible: true, opacity: 1 },
    {
      id: 'eyes',
      name: 'Ojos',
      visible: true,
      opacity: 1,
      attachment: {
        enabled: true,
        targetLayerId: 'ball',
        targetLocalX: 0,
        targetLocalY: 0,
        refTargetCenterX: 0,
        refTargetCenterY: 0,
        refFrameIndex: 0,
        followPosition: true,
        followRotation: true,
        followScale: false,
      },
    },
    {
      id: 'hat',
      name: 'Sombrero',
      visible: true,
      opacity: 1,
      attachment: {
        enabled: true,
        targetLayerId: 'eyes',
        targetLocalX: 0,
        targetLocalY: 0,
        refTargetCenterX: 0,
        refTargetCenterY: 0,
        refFrameIndex: 0,
        followPosition: true,
        followRotation: true,
        followScale: false,
      },
    },
  ];

  const cleaned = clearBrokenAttachmentsOnLayerDelete(layers, 'ball');
  assert.equal(cleaned[1].attachment, null);
  assert.equal(cleaned[2].attachment?.targetLayerId, 'eyes');
});

test('createLayerAttachmentConfig defaults followScale=true and moveTogether=true, and propagates Mover Obj. on same frame', () => {
  const frames = [
    makeFrame('f1', [makeCircle('b1', 'ball', 600, 200, 65), makeBitmap('e1', 'eyes', 540, 175, 120, 40)]),
  ];
  const layers: LayerMeta[] = [
    { id: 'ball', name: 'Animación', visible: true, opacity: 1 },
    { id: 'eyes', name: 'Ojos', visible: true, opacity: 1 },
  ];

  const att = createLayerAttachmentConfig({
    layers,
    childLayerId: 'eyes',
    targetLayerId: 'ball',
    width: 1200,
    height: 900,
    frames,
    currentFrameIndex: 0,
  });
  assert.ok(att);
  assert.equal(att.followScale, true);
  assert.equal(att.moveTogether, true);
  layers[1].attachment = att;

  // Mutate target liveTransform via Mover Obj. AFTER attaching
  layers[0].liveTransform = {
    offsetX: 120,
    offsetY: 80,
    rotation: 30,
    scale: 1.5,
    motionLoop: {
      enabled: false,
      mode: 'none',
      speed: 1,
      amplitudeX: 0,
      amplitudeY: 0,
      rotateAngle: 0,
    },
  };

  const res = computeLayerAttachmentMatrix(layers[1], layers, frames[0].elements, 1200, 900, null, 0, frames, 0);
  assert.equal(res.hasTransform, true);
  assert.ok(Math.abs(res.deltaRotDeg - 30) < 0.05);
  assert.ok(Math.abs(res.scaleX - 1.5) < 0.005);
  assert.ok(Math.abs(res.scaleY - 1.5) < 0.005);

  // Target center (600, 200) under liveTransform around canvas center (600, 450)
  // rotates (0, -250) * 1.5 by 30deg + offset (120, 80) + (600, 450)
  const rad = (30 * Math.PI) / 180;
  const expectedX = 600 + 120 + (0 * Math.cos(rad) - -250 * 1.5 * Math.sin(rad));
  const expectedY = 450 + 80 + (0 * Math.sin(rad) + -250 * 1.5 * Math.cos(rad));
  const childAnchorMoved = applyPoint(res.matrix, 600, 200);
  assert.ok(Math.abs(childAnchorMoved.x - expectedX) < 0.1);
  assert.ok(Math.abs(childAnchorMoved.y - expectedY) < 0.1);
});

test('welded offset pivot keeps child glued onto rotated and scaled target instead of swinging off in an arc', () => {
  // Child drawn at (600, 400), shifted up -200px onto ball at (600, 200) via manual Fijación offset
  const frames = [
    makeFrame('f1', [makeCircle('b1', 'ball', 600, 200, 65), makeBitmap('e1', 'eyes', 540, 380, 120, 40)]),
  ];
  const layers: LayerMeta[] = [
    {
      id: 'ball',
      name: 'Bola',
      visible: true,
      opacity: 1,
      peg: {
        parentLayerId: null,
        pivotX: 600,
        pivotY: 200,
        offsetX: 0,
        offsetY: 0,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
      },
    },
    { id: 'eyes', name: 'Ojos', visible: true, opacity: 1 },
  ];
  const att = createLayerAttachmentConfig({
    layers,
    childLayerId: 'eyes',
    targetLayerId: 'ball',
    width: 1200,
    height: 900,
    frames,
    currentFrameIndex: 0,
  });
  assert.ok(att);
  att.offsetY = -200; // Moves local (600, 400) -> world (600, 200)
  layers[1].attachment = att;

  // Now rotate + scale target around its center via pegPoses on the SAME frame (F1)
  const pegPoses = {
    ball: { offsetX: 100, offsetY: 50, rotation: 90, scaleX: 1.5, scaleY: 1.5 },
  };
  const ballCenter = { x: 600, y: 200 };
  const res = computeLayerAttachmentMatrix(layers[1], layers, frames[0].elements, 1200, 900, pegPoses, 0, frames, 0);

  // Child local point (600, 400) must map directly to target new world center (600 + 100, 200 + 50)
  // regardless of 90deg rotation or 1.5x scale!
  const weldedPos = applyPoint(res.matrix, 600, 400);
  assert.ok(Math.abs(weldedPos.x - (ballCenter.x + 100)) < 0.2, `weldedX=${weldedPos.x}`);
  assert.ok(Math.abs(weldedPos.y - (ballCenter.y + 50)) < 0.2, `weldedY=${weldedPos.y}`);

  // A child point +20px to the right of child center (620, 400) should rotate 90deg -> +30px downward
  const rightEyeCorner = applyPoint(res.matrix, 620, 400);
  assert.ok(Math.abs(rightEyeCorner.x - (ballCenter.x + 100)) < 0.2);
  assert.ok(Math.abs(rightEyeCorner.y - (ballCenter.y + 50 + 30)) < 0.2);
});

test('resolveAttachmentGroupRoot & getAttachmentGroupLayerIds resolve chains and respect moveTogether toggle', () => {
  const frames = [
    makeFrame('f1', [
      makeCircle('body1', 'body', 500, 400, 80),
      makeCircle('head1', 'head', 500, 280, 50),
      makeBitmap('hat1', 'hat', 470, 220, 60, 30),
    ]),
  ];
  const layers: LayerMeta[] = [
    { id: 'body', name: 'Cuerpo', visible: true, opacity: 1 },
    { id: 'head', name: 'Cabeza', visible: true, opacity: 1 },
    { id: 'hat', name: 'Sombrero', visible: true, opacity: 1 },
  ];

  layers[1].attachment = createLayerAttachmentConfig({
    layers,
    childLayerId: 'head',
    targetLayerId: 'body',
    width: 1200,
    height: 900,
    frames,
    currentFrameIndex: 0,
  });
  layers[2].attachment = createLayerAttachmentConfig({
    layers,
    childLayerId: 'hat',
    targetLayerId: 'head',
    width: 1200,
    height: 900,
    frames,
    currentFrameIndex: 0,
  });

  assert.equal(resolveAttachmentGroupRoot('hat', layers), 'body');
  assert.equal(resolveAttachmentGroupRoot('head', layers), 'body');
  assert.equal(resolveAttachmentGroupRoot('body', layers), 'body');
  assert.deepEqual(getAttachmentGroupLayerIds('hat', layers), ['body', 'head', 'hat']);

  // Detach hat from moveTogether -> hat resolves to itself, while head+body stay grouped
  layers[2].attachment!.moveTogether = false;
  assert.equal(resolveAttachmentGroupRoot('hat', layers), 'hat');
  assert.deepEqual(getAttachmentGroupLayerIds('head', layers), ['body', 'head']);
});

test('Transformar live session and committed frameTransformDeltaByLayer move, rotate, and scale pinned children', () => {
  const frames = [
    makeFrame('f1', [makeCircle('b1', 'ball', 600, 200, 65), makeBitmap('e1', 'eyes', 540, 175, 120, 40)]),
  ];
  const layers: LayerMeta[] = [
    { id: 'ball', name: 'Animación', visible: true, opacity: 1 },
    { id: 'eyes', name: 'Ojos', visible: true, opacity: 1 },
  ];

  layers[1].attachment = createLayerAttachmentConfig({
    layers,
    childLayerId: 'eyes',
    targetLayerId: 'ball',
    width: 1200,
    height: 900,
    frames,
    currentFrameIndex: 0,
  });

  // Live Transformar quad moved (+150, +100), rotated 45deg, scaled 1.4x around center (750, 300)
  const rad = (45 * Math.PI) / 180;
  const hw = 65 * 1.4;
  const hh = 65 * 1.4;
  const rotPt = (lx: number, ly: number) => ({
    x: 750 + (lx * Math.cos(rad) - ly * Math.sin(rad)),
    y: 300 + (lx * Math.sin(rad) + ly * Math.cos(rad)),
  });
  const liveOverride = {
    layerId: 'ball',
    sourceBounds: { x: 535, y: 135, width: 130, height: 130 },
    mode: 'free',
    corners: [rotPt(-hw, -hh), rotPt(hw, -hh), rotPt(hw, hh), rotPt(-hw, hh)] as [
      { x: number; y: number },
      { x: number; y: number },
      { x: number; y: number },
      { x: number; y: number },
    ],
  };

  const quadDelta = computeTransformSessionDelta(liveOverride);
  assert.ok(Math.abs(quadDelta.dx - 150) < 0.05);
  assert.ok(Math.abs(quadDelta.dy - 100) < 0.05);
  assert.ok(Math.abs(quadDelta.rotDeg - 45) < 0.05);
  assert.ok(Math.abs(quadDelta.scaleX - 1.4) < 0.01);

  const liveRes = computeLayerAttachmentMatrix(
    layers[1],
    layers,
    frames[0].elements,
    1200,
    900,
    null,
    0,
    frames,
    0,
    undefined,
    liveOverride
  );
  assert.ok(Math.abs(liveRes.deltaX - 150) < 0.1);
  assert.ok(Math.abs(liveRes.deltaY - 100) < 0.1);
  assert.ok(Math.abs(liveRes.deltaRotDeg - 45) < 0.1);
  assert.ok(Math.abs(liveRes.scaleX - 1.4) < 0.01);

  // Now simulate Aplicado: cropped ball bitmap at (750, 300) + frameTransformDeltaByLayer
  const bakedFrames = [
    {
      ...frames[0],
      elements: [makeBitmap('b-baked', 'ball', 750 - hw, 300 - hh, hw * 2, hh * 2), frames[0].elements[1]],
      frameTransformDeltaByLayer: {
        ball: { rotDeg: quadDelta.rotDeg, scale: Math.sqrt(quadDelta.scaleX * quadDelta.scaleY) },
      },
    },
  ];
  const bakedRes = computeLayerAttachmentMatrix(
    layers[1],
    layers,
    bakedFrames[0].elements,
    1200,
    900,
    null,
    0,
    bakedFrames,
    0
  );
  assert.ok(Math.abs(bakedRes.deltaX - 150) < 0.1);
  assert.ok(Math.abs(bakedRes.deltaY - 100) < 0.1);
  assert.ok(Math.abs(bakedRes.deltaRotDeg - 45) < 0.1);
  assert.ok(Math.abs(bakedRes.scaleX - 1.4) < 0.01);
});

test('computeAttachmentGroupWorldBounds wraps root and pinned child in rest coordinates', () => {
  const frames = [
    makeFrame('f1', [makeCircle('b1', 'ball', 600, 200, 65), makeBitmap('e1', 'eyes', 680, 180, 100, 40)]),
  ];
  const layers: LayerMeta[] = [
    { id: 'ball', name: 'Bola', visible: true, opacity: 1 },
    { id: 'eyes', name: 'Ojos', visible: true, opacity: 1 },
  ];
  layers[1].attachment = createLayerAttachmentConfig({
    layers,
    childLayerId: 'eyes',
    targetLayerId: 'ball',
    width: 1200,
    height: 900,
    frames,
    currentFrameIndex: 0,
  });

  const bounds = computeAttachmentGroupWorldBounds('ball', layers, frames[0].elements, 1200, 900, null, 0, frames, 0);
  assert.ok(bounds);
  assert.ok(bounds.x <= 535.1);
  assert.ok(bounds.x + bounds.width >= 779.9);
  assert.ok(bounds.y <= 135.1);
  assert.ok(bounds.y + bounds.height >= 264.9);
});

test('worldToLayerLocalPoint and layerLocalToWorldPoint invert moved, rotated, and scaled liveTransform exactly', () => {
  const layers: LayerMeta[] = [
    {
      id: 'layer-1',
      name: 'Capa 1',
      visible: true,
      opacity: 1,
      liveTransform: {
        offsetX: 185,
        offsetY: -120,
        rotation: 33,
        scale: 1.4,
        scaleX: 1.2,
        scaleY: 0.9,
        motionLoop: { enabled: false, mode: 'none', speed: 1, amplitudeX: 0, amplitudeY: 0, rotateAngle: 0 },
      },
    },
  ];
  const mat = computeLayerRenderTransformMatrix({
    layerId: 'layer-1',
    layers,
    elements: [],
    width: 1200,
    height: 900,
  });

  const worldPt = { x: 310, y: 215 };
  const localPt = worldToLayerLocalPoint(worldPt, mat);
  const roundTrip = layerLocalToWorldPoint(localPt, mat);

  assert.ok(Math.abs(roundTrip.x - worldPt.x) < 1e-6);
  assert.ok(Math.abs(roundTrip.y - worldPt.y) < 1e-6);
  // Ensure it actually transformed away from identity
  assert.ok(Math.hypot(localPt.x - worldPt.x, localPt.y - worldPt.y) > 50);
});

test('computeLayerRenderTransformMatrix includes parent attachment + peg + liveTransform and round-trips pinned child', () => {
  const frames = [
    makeFrame('f1', [makeCircle('b1', 'body', 600, 450, 80), makeBitmap('h1', 'head', 560, 320, 80, 80)]),
  ];
  const layers: LayerMeta[] = [
    {
      id: 'body',
      name: 'Cuerpo',
      visible: true,
      opacity: 1,
      peg: {
        parentLayerId: null,
        pivotX: 600,
        pivotY: 450,
        offsetX: 160,
        offsetY: 95,
        rotation: 25,
        scaleX: 1.15,
        scaleY: 1.15,
      },
    },
    { id: 'head', name: 'Cabeza', visible: true, opacity: 1 },
  ];
  layers[1].attachment = createLayerAttachmentConfig({
    layers,
    childLayerId: 'head',
    targetLayerId: 'body',
    width: 1200,
    height: 900,
    frames,
    currentFrameIndex: 0,
  });

  // Move body further after pinning
  layers[0].liveTransform = {
    offsetX: -140,
    offsetY: 110,
    rotation: 15,
    scale: 1.1,
    scaleX: 1,
    scaleY: 1,
    motionLoop: { enabled: false, mode: 'none', speed: 1, amplitudeX: 0, amplitudeY: 0, rotateAngle: 0 },
  };

  const childMat = computeLayerRenderTransformMatrix({
    layerId: 'head',
    layers,
    elements: frames[0].elements,
    width: 1200,
    height: 900,
    allFrames: frames,
    currentFrameIndex: 0,
  });

  const worldPt = { x: 420, y: 260 };
  const localPt = worldToLayerLocalPoint(worldPt, childMat);
  const backWorld = layerLocalToWorldPoint(localPt, childMat);
  assert.ok(Math.abs(backWorld.x - worldPt.x) < 1e-5);
  assert.ok(Math.abs(backWorld.y - worldPt.y) < 1e-5);
});

test('computeMaterialLocalPlacement always centers material in visible canvas space and guards invalid sizes', () => {
  const layers: LayerMeta[] = [
    {
      id: 'moved',
      name: 'Movida',
      visible: true,
      opacity: 1,
      liveTransform: {
        offsetX: 520,
        offsetY: 380,
        rotation: 20,
        scale: 1.8,
        scaleX: 1,
        scaleY: 1,
        motionLoop: { enabled: false, mode: 'none', speed: 1, amplitudeX: 0, amplitudeY: 0, rotateAngle: 0 },
      },
    },
  ];
  const mat = computeLayerRenderTransformMatrix({
    layerId: 'moved',
    layers,
    elements: [],
    width: 1200,
    height: 900,
  });

  const placement = computeMaterialLocalPlacement({
    canvasWidth: 1200,
    canvasHeight: 900,
    itemWidth: 1200,
    itemHeight: 800,
    layerMatrix: mat,
    maxFraction: 0.45,
    fitMode: 'fit',
  });

  const corners = computeLayerElementWorldRectCorners(placement, mat);
  const worldCenterX = (corners[0].x + corners[2].x) / 2;
  const worldCenterY = (corners[0].y + corners[2].y) / 2;
  assert.ok(Math.abs(worldCenterX - 600) < 2.5);
  assert.ok(Math.abs(worldCenterY - 450) < 2.5);

  const worldW = Math.hypot(corners[1].x - corners[0].x, corners[1].y - corners[0].y);
  const worldH = Math.hypot(corners[3].x - corners[0].x, corners[3].y - corners[0].y);
  assert.ok(worldW <= 900 * 0.45 + 3);
  assert.ok(worldH <= 900 * 0.45 + 3);
  // Preserves 3:2 aspect ratio
  assert.ok(Math.abs(worldW / worldH - 1.5) < 0.05);

  // Guards 0/NaN dimensions safely
  const guarded = computeMaterialLocalPlacement({
    canvasWidth: 1200,
    canvasHeight: 900,
    itemWidth: 0,
    itemHeight: Number.NaN,
    layerMatrix: [1, 0, 0, 1, 0, 0],
  });
  assert.ok(guarded.width >= 16 && guarded.height >= 16);
  assert.ok(Number.isFinite(guarded.x) && Number.isFinite(guarded.y));
});

test('computeLayerScratchBounds keeps identity unexpanded and expands moved layers to cover negative local coords', () => {
  const idBounds = computeLayerScratchBounds(1200, 900, [1, 0, 0, 1, 0, 0]);
  assert.equal(idBounds.isExpanded, false);
  assert.equal(idBounds.x, 0);
  assert.equal(idBounds.y, 0);
  assert.equal(idBounds.width, 1200);
  assert.equal(idBounds.height, 900);

  // Layer moved +310 right, +226 down -> world (0, 0) maps to local (-310, -226)
  const movedBounds = computeLayerScratchBounds(1200, 900, [1, 0, 0, 1, 310, 226]);
  assert.equal(movedBounds.isExpanded, true);
  assert.ok(movedBounds.x <= -310);
  assert.ok(movedBounds.y <= -226);
  assert.ok(movedBounds.x + movedBounds.width >= 1200);
  assert.ok(movedBounds.y + movedBounds.height >= 900);
});

test('computeLayerParentTransformMatrix includes peg and attachment while excluding own liveTransform', () => {
  const layers: LayerMeta[] = [
    {
      id: 'parent',
      name: 'Padre',
      visible: true,
      opacity: 1,
      peg: {
        parentLayerId: null,
        offsetX: 120,
        offsetY: 80,
        rotation: 90,
        scaleX: 1,
        scaleY: 1,
      },
      liveTransform: {
        offsetX: 250,
        offsetY: -100,
        rotation: 30,
        scale: 1.5,
        scaleX: 1,
        scaleY: 1,
        motionLoop: { enabled: false, mode: 'none', speed: 1, amplitudeX: 0, amplitudeY: 0, rotateAngle: 0 },
      },
    },
  ];
  const fullMat = computeLayerRenderTransformMatrix({
    layerId: 'parent',
    layers,
    elements: [],
    width: 1200,
    height: 900,
  });
  const parentOnlyMat = computeLayerParentTransformMatrix({
    layerId: 'parent',
    layers,
    elements: [],
    width: 1200,
    height: 900,
  });

  // Parent-only should reflect peg (+120, +80, 90deg) around (600, 450), NOT liveTransform
  const pCenter = layerLocalToWorldPoint({ x: 600, y: 450 }, parentOnlyMat);
  assert.ok(Math.abs(pCenter.x - 720) < 0.01);
  assert.ok(Math.abs(pCenter.y - 530) < 0.01);
  const pRight = layerLocalToWorldPoint({ x: 700, y: 450 }, parentOnlyMat);
  assert.ok(Math.abs(pRight.x - 720) < 0.01);
  assert.ok(Math.abs(pRight.y - 630) < 0.01);

  // Full matrix must differ because liveTransform is included there
  const fullCenter = layerLocalToWorldPoint({ x: 600, y: 450 }, fullMat);
  assert.ok(Math.hypot(fullCenter.x - pCenter.x, fullCenter.y - pCenter.y) > 50);
});

test('fixation tracks rigged target bone translation, rotation, and localized head bend without double transform', () => {
  // Full body at center (600, 400): torso (480..720 x 140..660), eyes pinned on head at (600, 180)
  const frames: Frame[] = [
    {
      id: 'f1',
      elements: [
        makeBitmap('body1', 'body', 480, 140, 240, 520),
        makeBitmap('eyes1', 'eyes', 550, 160, 100, 40),
        makeBitmap('hat1', 'hat', 560, 110, 80, 35),
      ],
    },
  ];
  const layers: LayerMeta[] = [
    { id: 'body', name: 'Cuerpo', visible: true, opacity: 1 },
    { id: 'eyes', name: 'Ojos', visible: true, opacity: 1 },
    { id: 'hat', name: 'Sombrero', visible: true, opacity: 1 },
  ];

  // Attach eyes -> body, and hat -> eyes (multi-level chain on rigged skeleton)
  layers[1].attachment = createLayerAttachmentConfig({
    layers,
    childLayerId: 'eyes',
    targetLayerId: 'body',
    width: 1200,
    height: 900,
    frames,
    currentFrameIndex: 0,
  });
  layers[2].attachment = createLayerAttachmentConfig({
    layers,
    childLayerId: 'hat',
    targetLayerId: 'eyes',
    width: 1200,
    height: 900,
    frames,
    currentFrameIndex: 0,
  });
  assert.ok(layers[1].attachment);
  assert.ok(layers[2].attachment);
  // Eyes targetLocal should anchor near head (600, 180), not just body bbox center (600, 400)
  assert.ok(Math.abs(layers[1].attachment.targetLocalY - 180) < 1);

  // Bend neck/head bone: spine fixed at (600, 360), head (600, 180) bends +90 deg clockwise to (780, 360)!
  const posedBones = [
    {
      id: 'b-root',
      parentId: null,
      restX: 600,
      restY: 600,
      x: 600,
      y: 600,
      layerId: 'body',
    },
    {
      id: 'b-neck',
      parentId: 'b-root',
      restX: 600,
      restY: 360,
      x: 600,
      y: 360,
      layerId: 'body',
    },
    {
      id: 'b-head',
      parentId: 'b-neck',
      restX: 600,
      restY: 180,
      x: 780,
      y: 360,
      layerId: 'body',
    },
  ];
  const posedFrames: Frame[] = [
    {
      ...frames[0],
      rigBones: posedBones,
      rigLayerIds: ['body'],
    },
  ];

  const eyesAttach = computeLayerAttachmentMatrix(
    layers[1],
    layers,
    posedFrames[0].elements,
    1200,
    900,
    null,
    0,
    posedFrames,
    0
  );
  assert.equal(eyesAttach.hasTransform, true);
  // At head tip (600, 180), eyes must move close to (780, 360) and rotate ~+90 deg clockwise!
  const movedEyesCenter = applyPoint(eyesAttach.matrix, 600, 180);
  assert.ok(Math.abs(movedEyesCenter.x - 780) < 12, `expected ~780, got ${movedEyesCenter.x}`);
  assert.ok(Math.abs(movedEyesCenter.y - 360) < 12, `expected ~360, got ${movedEyesCenter.y}`);
  assert.ok(eyesAttach.deltaRotDeg > 65 && eyesAttach.deltaRotDeg < 115, `got rot=${eyesAttach.deltaRotDeg}`);

  // Multi-level hat pinned to eyes must follow the posed eyes + head!
  const hatAttach = computeLayerAttachmentMatrix(
    layers[2],
    layers,
    posedFrames[0].elements,
    1200,
    900,
    null,
    0,
    posedFrames,
    0
  );
  const movedHatCenter = applyPoint(hatAttach.matrix, 600, 128);
  assert.ok(movedHatCenter.x > movedEyesCenter.x + 25, `hat should rotate out past eyes (${movedHatCenter.x} vs ${movedEyesCenter.x})`);

  // Non-double-transform guard: if 'eyes' itself is ALSO in rigLayerIds (directly mesh-deformed),
  // computeLayerAttachmentMatrix must NOT double-apply the rig delta on top!
  const bothRiggedFrames: Frame[] = [
    {
      ...frames[0],
      rigBones: posedBones,
      rigLayerIds: ['body', 'eyes'],
    },
  ];
  const guardedAttach = computeLayerAttachmentMatrix(
    layers[1],
    layers,
    bothRiggedFrames[0].elements,
    1200,
    900,
    null,
    0,
    bothRiggedFrames,
    0
  );
  assert.equal(guardedAttach.hasTransform, false);
});

