import test from 'node:test';
import assert from 'node:assert/strict';
import type { CompositorNode, Frame, LayerMeta } from '../types/animation';

function installMockCanvasDom() {
  const makeCtx = () => ({
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    imageSmoothingEnabled: true,
    imageSmoothingQuality: 'high',
    filter: 'none',
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineCap: 'round',
    lineJoin: 'round',
    save() {},
    restore() {},
    clearRect() {},
    fillRect() {},
    drawImage() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    bezierCurveTo() {},
    arc() {},
    closePath() {},
    fill() {},
    stroke() {},
    translate() {},
    rotate() {},
    scale() {},
    transform() {},
    setTransform() {},
    getImageData(_x: number, _y: number, w: number, h: number) {
      return { data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h };
    },
    putImageData() {},
  });

  let canvasSeq = 0;
  const fakeDoc = {
    createElement(tag: string) {
      if (tag !== 'canvas') return {};
      const id = ++canvasSeq;
      const ctx = makeCtx();
      return {
        width: 100,
        height: 100,
        getContext() {
          return ctx;
        },
        toDataURL() {
          return `data:image/png;base64,MOCK_CANVAS_${id}`;
        },
      };
    },
  };

  (globalThis as Record<string, unknown>).document = fakeDoc;
}

installMockCanvasDom();

import {
  flattenVisibleLayersInFrames,
  mergeLayerDownInFrames,
  mergeLayerUpInFrames,
} from './superProTools';

test('mergeLayerDownInFrames combines 2 layers into 1 unified layer and clears stale effects/poses', () => {
  const layers: LayerMeta[] = [
    {
      id: 'layer-a',
      name: 'Fondo',
      visible: true,
      opacity: 0.75,
      blendMode: 'multiply',
      alphaLock: true,
      liveEffects: {
        blur: { enabled: true, radius: 4 },
      } as LayerMeta['liveEffects'],
    },
    {
      id: 'layer-b',
      name: 'Brillo',
      visible: true,
      opacity: 0.5,
      blendMode: 'screen',
      liveTransform: {
        offsetX: 0,
        offsetY: 0,
        rotation: 0,
        scale: 1,
        motionLoop: {
          enabled: true,
          mode: 'vertical',
          amplitudeX: 0,
          amplitudeY: 10,
          rotateAngle: 0,
          speed: 1,
        },
      },
    },
  ];

  const frames: Frame[] = [
    {
      id: 'f-1',
      elements: [
        {
          id: 'el-a',
          layerId: 'layer-a',
          type: 'path',
          x: 0,
          y: 0,
          points: [{ x: 10, y: 10 }, { x: 40, y: 40 }],
          fill: 'transparent',
          stroke: '#000',
          strokeWidth: 4,
          opacity: 1,
        },
        {
          id: 'el-b',
          layerId: 'layer-b',
          type: 'path',
          x: 0,
          y: 0,
          points: [{ x: 20, y: 20 }, { x: 60, y: 60 }],
          fill: 'transparent',
          stroke: '#fff',
          strokeWidth: 4,
          opacity: 1,
        },
      ],
      rigLayerIds: ['layer-a', 'layer-b'],
      rigBones: [
        {
          id: 'b-1',
          layerId: 'layer-b',
          name: 'Arm',
          x: 10,
          y: 10,
          restX: 10,
          restY: 10,
          parentId: null,
        } as NonNullable<Frame['rigBones']>[number],
      ],
      liveEffectsByLayer: {
        'layer-a': null,
        'layer-b': null,
      },
      pegPoses: {
        'layer-b': { x: 12, y: 8, rotation: 0, scaleX: 1, scaleY: 1 } as never,
      },
    },
  ];

  const nodes: CompositorNode[] = [
    {
      id: 'n1',
      kind: 'cutter',
      name: 'Cut',
      targetLayerId: 'layer-b',
      matteLayerId: 'layer-a',
      enabled: true,
      x: 0,
      y: 0,
    },
  ];

  const res = mergeLayerDownInFrames(200, 200, layers, frames, 'layer-b', 'all', nodes);
  assert.ok(res);
  assert.equal(res.nextLayers.length, 1);
  assert.equal(res.nextActiveLayerId, 'layer-a');
  assert.equal(res.nextLayers[0].id, 'layer-a');
  assert.equal(res.nextLayers[0].opacity, 1);
  assert.equal(res.nextLayers[0].blendMode, 'source-over');
  assert.equal(res.nextLayers[0].alphaLock, false);
  assert.equal(res.nextLayers[0].liveEffects, null);
  assert.equal(res.nextLayers[0].liveTransform, null);
  assert.equal(res.nextLayers[0].peg, null);

  assert.equal(res.nextFrames[0].elements.length, 1);
  assert.equal(res.nextFrames[0].elements[0].layerId, 'layer-a');
  assert.equal(res.nextFrames[0].elements[0].type, 'bitmap');
  assert.deepEqual(res.nextFrames[0].rigLayerIds, ['layer-a']);
  assert.equal(res.nextFrames[0].rigBones?.[0].layerId, 'layer-a');
  assert.equal(res.nextFrames[0].liveEffectsByLayer, undefined);
  assert.equal(res.nextFrames[0].pegPoses, undefined);
  // Self-referential cutter node after merging target & matte into same layer is pruned cleanly
  assert.deepEqual(res.nextCompositorNodes, []);
});

test('mergeLayerUpInFrames combines 2 layers into top layer (2 = 1) and preserves bottom->top element order on unbaked frames', () => {
  const layers: LayerMeta[] = [
    { id: 'layer-1', name: 'Base', visible: true, opacity: 1 },
    { id: 'layer-2', name: 'Top', visible: true, opacity: 1 },
  ];
  const frames: Frame[] = [
    {
      id: 'f-0',
      elements: [
        {
          id: 'e-top-first',
          layerId: 'layer-2',
          type: 'path',
          x: 0,
          y: 0,
          points: [{ x: 1, y: 1 }, { x: 5, y: 5 }],
          fill: 'transparent',
          stroke: '#f00',
          strokeWidth: 2,
          opacity: 1,
        },
        {
          id: 'e-bot-second',
          layerId: 'layer-1',
          type: 'path',
          x: 0,
          y: 0,
          points: [{ x: 2, y: 2 }, { x: 6, y: 6 }],
          fill: 'transparent',
          stroke: '#00f',
          strokeWidth: 2,
          opacity: 1,
        },
      ],
    },
    {
      id: 'f-1',
      elements: [
        {
          id: 'e2-top',
          layerId: 'layer-2',
          type: 'path',
          x: 0,
          y: 0,
          points: [{ x: 1, y: 1 }, { x: 5, y: 5 }],
          fill: 'transparent',
          stroke: '#f00',
          strokeWidth: 2,
          opacity: 1,
        },
        {
          id: 'e2-bot',
          layerId: 'layer-1',
          type: 'path',
          x: 0,
          y: 0,
          points: [{ x: 2, y: 2 }, { x: 6, y: 6 }],
          fill: 'transparent',
          stroke: '#00f',
          strokeWidth: 2,
          opacity: 1,
        },
      ],
    },
  ];

  // Merge single frame 0 up -> layers still become 1, frame 0 baked, frame 1 preserves lower-then-upper draw order
  const res = mergeLayerUpInFrames(120, 120, layers, frames, 'layer-1', 0);
  assert.ok(res);
  assert.equal(res.nextLayers.length, 1);
  assert.equal(res.nextActiveLayerId, 'layer-2');
  assert.equal(res.nextFrames[0].elements.length, 1);
  assert.equal(res.nextFrames[0].elements[0].type, 'bitmap');
  assert.deepEqual(
    res.nextFrames[1].elements.map((e) => e.id),
    ['e2-bot', 'e2-top']
  );
  assert.ok(res.nextFrames[1].elements.every((e) => e.layerId === 'layer-2'));
});

test('flattenVisibleLayersInFrames merges all visible layers into 1 and preserves hidden layers separately', () => {
  const layers: LayerMeta[] = [
    { id: 'hidden-ref', name: 'Ref', visible: false, opacity: 1 },
    { id: 'vis-1', name: 'Sketch', visible: true, opacity: 1 },
    { id: 'vis-2', name: 'Ink', visible: true, opacity: 1 },
  ];
  const frames: Frame[] = [
    {
      id: 'f-0',
      elements: [
        {
          id: 'h1',
          layerId: 'hidden-ref',
          type: 'path',
          x: 0,
          y: 0,
          points: [{ x: 1, y: 1 }],
          fill: 'transparent',
          stroke: '#999',
          strokeWidth: 1,
          opacity: 1,
        },
        {
          id: 'v1',
          layerId: 'vis-1',
          type: 'path',
          x: 0,
          y: 0,
          points: [{ x: 2, y: 2 }, { x: 8, y: 8 }],
          fill: 'transparent',
          stroke: '#000',
          strokeWidth: 2,
          opacity: 1,
        },
        {
          id: 'v2',
          layerId: 'vis-2',
          type: 'path',
          x: 0,
          y: 0,
          points: [{ x: 3, y: 3 }, { x: 9, y: 9 }],
          fill: 'transparent',
          stroke: '#111',
          strokeWidth: 2,
          opacity: 1,
        },
      ],
    },
  ];

  const res = flattenVisibleLayersInFrames(100, 100, layers, frames, 'all');
  assert.equal(res.nextLayers.length, 2);
  assert.equal(res.nextLayers[0].id, 'hidden-ref');
  assert.equal(res.nextLayers[1].id, res.nextActiveLayerId);
  assert.equal(res.nextFrames[0].elements.length, 2);
  assert.equal(res.nextFrames[0].elements[0].layerId, 'hidden-ref');
  assert.equal(res.nextFrames[0].elements[1].layerId, res.nextActiveLayerId);
  assert.equal(res.nextFrames[0].elements[1].type, 'bitmap');
});
