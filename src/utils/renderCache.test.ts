import test from 'node:test';
import assert from 'node:assert/strict';
import { CanvasElement } from '../types/animation';
import {
  BoundedLruCache,
  chunkArray,
  computeLayerContentSignature,
} from './renderCache';

function makeStroke(id: string, xOffset = 0): CanvasElement {
  return {
    id,
    layerId: 'layer-1',
    type: 'path',
    x: 100 + xOffset,
    y: 120,
    fill: 'transparent',
    stroke: '#111827',
    strokeWidth: 4,
    opacity: 1,
    points: [
      { x: 100 + xOffset, y: 120 },
      { x: 140 + xOffset, y: 160 },
      { x: 180 + xOffset, y: 200 },
    ],
  };
}

test('BoundedLruCache caps active entries and invokes onEvict on least-recently-used removal', () => {
  const evicted: string[] = [];
  const cache = new BoundedLruCache<string, { tag: string }>(3, (val, key) => {
    evicted.push(`${key}:${val.tag}`);
  });

  cache.set('a', { tag: '1' });
  cache.set('b', { tag: '2' });
  cache.set('c', { tag: '3' });
  // Touch 'a' so 'b' becomes least-recently-used
  assert.equal(cache.get('a')?.tag, '1');

  cache.set('d', { tag: '4' });
  assert.equal(cache.size, 3);
  assert.equal(cache.has('b'), false);
  assert.equal(cache.has('a'), true);
  assert.deepEqual(evicted, ['b:2']);

  const cleared = cache.clear();
  assert.equal(cleared, 3);
  assert.equal(cache.size, 0);
  assert.equal(evicted.length, 4);
});

test('computeLayerContentSignature matches across cloned artwork arrays and detects geometry/bitmap edits', () => {
  const original = [makeStroke('s1', 0)];
  const cloned = JSON.parse(JSON.stringify(original)) as CanvasElement[];

  const sig1 = computeLayerContentSignature('layer-1:1280x720', original);
  const sig2 = computeLayerContentSignature('layer-1:1280x720', cloned);
  assert.equal(sig1, sig2);

  // Editing an interior stroke point invalidates signature
  cloned[0].points![1].y += 15;
  const sigEdited = computeLayerContentSignature('layer-1:1280x720', cloned);
  assert.notEqual(sig1, sigEdited);

  // Changing bitmap readiness invalidates signature cleanly
  const bmp: CanvasElement = {
    id: 'img-1',
    layerId: 'layer-1',
    type: 'bitmap',
    x: 0,
    y: 0,
    width: 200,
    height: 200,
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: 1,
    dataUrl: 'data:image/png;base64,AAAABBBBCCCCDDDDEEEEFFFFGGGGHHHHIIIIJJJJ',
  };
  const sigNotReady = computeLayerContentSignature('layer-1:1280x720', [bmp], () => false);
  const sigReady = computeLayerContentSignature('layer-1:1280x720', [bmp], () => true);
  assert.notEqual(sigNotReady, sigReady);
});

test('chunkArray groups URL batches cleanly', () => {
  assert.deepEqual(chunkArray([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
  assert.deepEqual(chunkArray([], 4), []);
});
