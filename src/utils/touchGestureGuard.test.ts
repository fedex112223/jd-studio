import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PINCH_RELEASE_COOLDOWN_MS,
  clearExpiredPinchLatch,
  createTouchPinchGuardState,
  isSinglePointerBlockedByPinch,
  updateTouchPinchGuardOnCount,
} from './touchGestureGuard';

test('single finger touch does not block when no pinch occurred', () => {
  let state = createTouchPinchGuardState();
  state = updateTouchPinchGuardOnCount(state, 1, 1000);
  assert.equal(isSinglePointerBlockedByPinch(state, 1000), false);

  state = updateTouchPinchGuardOnCount(state, 0, 1100);
  assert.equal(isSinglePointerBlockedByPinch(state, 1100), false);
});

test('two-finger pinch latches guard and keeps blocking when first finger lifts (2 -> 1)', () => {
  let state = createTouchPinchGuardState();
  state = updateTouchPinchGuardOnCount(state, 1, 1000);
  state = updateTouchPinchGuardOnCount(state, 2, 1020);
  assert.equal(state.pinchLatched, true);
  assert.equal(isSinglePointerBlockedByPinch(state, 1020), true);

  // First finger lifts while second finger is still touching screen
  state = updateTouchPinchGuardOnCount(state, 1, 1400);
  assert.equal(state.pinchLatched, true);
  assert.equal(state.releasedAllAtMs, null);
  assert.equal(isSinglePointerBlockedByPinch(state, 1450), true);
  assert.equal(isSinglePointerBlockedByPinch(state, 2500), true);
});

test('blocks during settle cooldown after all fingers lift, then unblocks cleanly', () => {
  let state = createTouchPinchGuardState();
  state = updateTouchPinchGuardOnCount(state, 2, 1000);
  state = updateTouchPinchGuardOnCount(state, 1, 1300);
  state = updateTouchPinchGuardOnCount(state, 0, 1350);

  assert.equal(isSinglePointerBlockedByPinch(state, 1350), true);
  assert.equal(isSinglePointerBlockedByPinch(state, 1350 + PINCH_RELEASE_COOLDOWN_MS - 1), true);
  assert.equal(isSinglePointerBlockedByPinch(state, 1350 + PINCH_RELEASE_COOLDOWN_MS), false);

  const cleared = clearExpiredPinchLatch(state, 1350 + PINCH_RELEASE_COOLDOWN_MS);
  assert.equal(cleared.pinchLatched, false);
  assert.equal(cleared.releasedAllAtMs, null);
});

test('placing a new finger before cooldown ends keeps pinch blocked until all release again', () => {
  let state = createTouchPinchGuardState();
  state = updateTouchPinchGuardOnCount(state, 2, 1000);
  state = updateTouchPinchGuardOnCount(state, 0, 1200);
  // Touching quickly during cooldown
  state = updateTouchPinchGuardOnCount(state, 1, 1250);
  assert.equal(isSinglePointerBlockedByPinch(state, 1250), true);
  assert.equal(state.releasedAllAtMs, null);

  // Release all again starts fresh cooldown
  state = updateTouchPinchGuardOnCount(state, 0, 1300);
  assert.equal(isSinglePointerBlockedByPinch(state, 1350), true);
  assert.equal(isSinglePointerBlockedByPinch(state, 1300 + PINCH_RELEASE_COOLDOWN_MS + 1), false);
});
