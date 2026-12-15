import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSingleTapStrokeRadius,
  filterLayerElementsBySubLayerVisibility,
  isZeroLengthPathStroke,
  needsIsolatedSubLayerCompositing,
  resolveAlphaLockDrawParams,
  resolveElementEffectiveSubLayer,
  resolveEraserSubLayer,
} from './eraserHelpers';

test('resolveEraserSubLayer targets both sublayers when both are visible and scopes when one is hidden', () => {
  assert.equal(resolveEraserSubLayer(undefined), 'all');
  assert.equal(resolveEraserSubLayer({ lineArtVisible: true, colorArtVisible: true }), 'all');
  assert.equal(resolveEraserSubLayer({ lineArtVisible: true, colorArtVisible: false }), 'line-art');
  assert.equal(resolveEraserSubLayer({ lineArtVisible: false, colorArtVisible: true }), 'color-art');
  assert.equal(resolveEraserSubLayer({ lineArtVisible: false, colorArtVisible: false }), 'all');
});

test('resolveElementEffectiveSubLayer treats legacy erasers and erase-masks without subLayer as all', () => {
  assert.equal(
    resolveElementEffectiveSubLayer({ type: 'path', isEraser: true, subLayer: undefined }),
    'all'
  );
  assert.equal(
    resolveElementEffectiveSubLayer({ type: 'erase-mask', isEraser: false, subLayer: undefined }),
    'all'
  );
  assert.equal(
    resolveElementEffectiveSubLayer({ type: 'path', isEraser: false, subLayer: undefined }),
    'line-art'
  );
  assert.equal(
    resolveElementEffectiveSubLayer({ type: 'path', isEraser: false, subLayer: 'color-art' }),
    'color-art'
  );
  assert.equal(
    resolveElementEffectiveSubLayer({ type: 'path', isEraser: true, subLayer: 'color-art' }),
    'color-art'
  );
});

test('resolveAlphaLockDrawParams preserves destination-out for erasers and source-atop with preserveComposite for paint', () => {
  assert.deepEqual(resolveAlphaLockDrawParams({ type: 'path', isEraser: true }, true), {
    compositeOperation: 'destination-out',
    preserveComposite: false,
  });
  assert.deepEqual(resolveAlphaLockDrawParams({ type: 'erase-mask', isEraser: false }, true), {
    compositeOperation: 'destination-out',
    preserveComposite: false,
  });
  assert.deepEqual(resolveAlphaLockDrawParams({ type: 'path', isEraser: false }, true), {
    compositeOperation: 'source-atop',
    preserveComposite: true,
  });
  assert.deepEqual(resolveAlphaLockDrawParams({ type: 'path', isEraser: false }, false), {
    compositeOperation: 'source-over',
    preserveComposite: false,
  });
});

test('computeSingleTapStrokeRadius keeps full radius for erasers regardless of taperStart', () => {
  assert.equal(computeSingleTapStrokeRadius(24, 0.35, true), 12);
  assert.equal(computeSingleTapStrokeRadius(24, 0.12, true), 12);
  assert.equal(computeSingleTapStrokeRadius(1, 0.1, true), 0.8);
  assert.ok(Math.abs(computeSingleTapStrokeRadius(24, 0.35, false) - 4.2) < 1e-9);
});

test('isZeroLengthPathStroke detects stationary clicks vs actual dragged strokes', () => {
  assert.equal(isZeroLengthPathStroke([]), true);
  assert.equal(isZeroLengthPathStroke([{ x: 100, y: 100 }]), true);
  assert.equal(
    isZeroLengthPathStroke([
      { x: 100, y: 100 },
      { x: 100.1, y: 100.1 },
    ]),
    true
  );
  assert.equal(
    isZeroLengthPathStroke([
      { x: 100, y: 100 },
      { x: 105, y: 100 },
    ]),
    false
  );
});

test('filterLayerElementsBySubLayerVisibility preserves chronological order and respects sublayer toggles', () => {
  const elements = [
    { id: 'c1', layerId: 'l1', type: 'fill' as const, isEraser: false, subLayer: 'color-art' as const },
    { id: 'l1', layerId: 'l1', type: 'path' as const, isEraser: false, subLayer: 'line-art' as const },
    { id: 'e1', layerId: 'l1', type: 'path' as const, isEraser: true, subLayer: 'all' as const },
    { id: 'c2', layerId: 'l1', type: 'fill' as const, isEraser: false, subLayer: 'color-art' as const },
    { id: 'other', layerId: 'l2', type: 'path' as const, isEraser: false, subLayer: 'line-art' as const },
  ];

  assert.equal(needsIsolatedSubLayerCompositing(elements), true);

  const bothVisible = filterLayerElementsBySubLayerVisibility(
    { id: 'l1', lineArtVisible: true, colorArtVisible: true },
    elements
  );
  assert.deepEqual(
    bothVisible.map((e) => e.id),
    ['c1', 'l1', 'e1', 'c2']
  );

  const onlyColorVisible = filterLayerElementsBySubLayerVisibility(
    { id: 'l1', lineArtVisible: false, colorArtVisible: true },
    elements
  );
  assert.deepEqual(
    onlyColorVisible.map((e) => e.id),
    ['c1', 'e1', 'c2']
  );

  const onlyLineVisible = filterLayerElementsBySubLayerVisibility(
    { id: 'l1', lineArtVisible: true, colorArtVisible: false },
    elements
  );
  assert.deepEqual(
    onlyLineVisible.map((e) => e.id),
    ['l1', 'e1']
  );
});
