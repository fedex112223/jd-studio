export const PINCH_RELEASE_COOLDOWN_MS = 220;

export interface TouchPinchGuardState {
  activePointerCount: number;
  pinchLatched: boolean;
  releasedAllAtMs: number | null;
}

export function createTouchPinchGuardState(): TouchPinchGuardState {
  return {
    activePointerCount: 0,
    pinchLatched: false,
    releasedAllAtMs: null,
  };
}

/**
 * Updates multi-touch pinch isolation state whenever pointer count changes.
 * Once 2 or more pointers are active, `pinchLatched` stays true even if one finger
 * lifts first (dropping count 2 -> 1), and only begins the cooldown timer once
 * all pointers have lifted (count === 0).
 */
export function updateTouchPinchGuardOnCount(
  state: TouchPinchGuardState,
  pointerCount: number,
  nowMs: number
): TouchPinchGuardState {
  const safeCount = Math.max(0, Math.floor(pointerCount));
  if (safeCount >= 2) {
    return {
      activePointerCount: safeCount,
      pinchLatched: true,
      releasedAllAtMs: null,
    };
  }

  if (safeCount === 1) {
    return {
      activePointerCount: 1,
      pinchLatched: state.pinchLatched,
      releasedAllAtMs: null,
    };
  }

  // safeCount === 0
  if (state.pinchLatched) {
    return {
      activePointerCount: 0,
      pinchLatched: true,
      releasedAllAtMs: state.releasedAllAtMs ?? nowMs,
    };
  }

  return {
    activePointerCount: 0,
    pinchLatched: false,
    releasedAllAtMs: null,
  };
}

/**
 * Returns true while multi-touch pinch is active OR during the brief settle window
 * after lifting all fingers, so neither single-finger canvas strokes/tools nor
 * floating UI buttons get accidentally triggered mid-pinch or on asymmetric lift.
 */
export function isSinglePointerBlockedByPinch(
  state: TouchPinchGuardState,
  nowMs: number,
  cooldownMs: number = PINCH_RELEASE_COOLDOWN_MS
): boolean {
  if (state.activePointerCount >= 2) return true;
  if (!state.pinchLatched) return false;
  if (state.releasedAllAtMs === null) return true;
  return nowMs - state.releasedAllAtMs < cooldownMs;
}

/**
 * Clears expired latch after cooldown completes so regular single-finger drawing resumes.
 */
export function clearExpiredPinchLatch(
  state: TouchPinchGuardState,
  nowMs: number,
  cooldownMs: number = PINCH_RELEASE_COOLDOWN_MS
): TouchPinchGuardState {
  if (
    state.activePointerCount === 0 &&
    state.pinchLatched &&
    state.releasedAllAtMs !== null &&
    nowMs - state.releasedAllAtMs >= cooldownMs
  ) {
    return createTouchPinchGuardState();
  }
  return state;
}
